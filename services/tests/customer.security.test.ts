import express from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  CustomerContext,
  CustomerService,
  HttpError,
  Membership,
  MembershipRepo,
  TokenOptions,
  createCustomerRouter,
  notImplementedService,
  signCustomerToken,
} from "../src/customer";

const AUTH: TokenOptions = { secret: "customer-secret-for-tests", issuer: "nkana-api", audience: "nkana-customer-app" };
const STAFF_SECRET = "staff-secret-for-tests";

// users: owner and tenant of account A, a revoked and a pending member, and the owner of account B
const MEMBERS: Record<string, Membership> = {
  "owner-a:acc-a": { role: "owner", status: "active", accountNumber: "NW-A-001" },
  "tenant-a:acc-a": { role: "tenant", status: "active", accountNumber: "NW-A-001" },
  "revoked-a:acc-a": { role: "tenant", status: "revoked", accountNumber: "NW-A-001" },
  "pending-a:acc-a": { role: "tenant", status: "pending", accountNumber: "NW-A-001" },
  "owner-b:acc-b": { role: "owner", status: "active", accountNumber: "NW-B-002" },
};
const repo: MembershipRepo = { findMembership: async (u, a) => MEMBERS[`${u}:${a}`] ?? null };

/** A service that records what it was asked and enforces per-account scoping like a real one must. */
function recordingService() {
  const calls: { method: string; ctx: CustomerContext; input?: unknown }[] = [];
  const notificationsByAccount: Record<string, string[]> = { "acc-a": ["n-a1"], "acc-b": ["n-b1"] };
  const rec = (method: string) => async (ctx: CustomerContext, input?: unknown) => {
    calls.push({ method, ctx, input });
    return { method, accountId: ctx.accountId };
  };
  const service: CustomerService = {
    ...notImplementedService,
    getMe: rec("getMe"),
    getProfile: rec("getProfile"),
    getBills: rec("getBills"),
    getTransactions: rec("getTransactions"),
    createPayment: rec("createPayment"),
    createComplaint: rec("createComplaint"),
    updateContact: rec("updateContact"),
    createApplication: rec("createApplication"),
    createLeakReport: rec("createLeakReport"),
    createSewerReport: rec("createSewerReport"),
    confirmPhoneChange: async (_ctx, input) => {
      if (input.code !== "123456") throw new HttpError(422, "That code is not correct.", "INVALID_CODE");
      return { ok: true };
    },
    markNotificationRead: async (ctx, id) => {
      calls.push({ method: "markNotificationRead", ctx, input: id });
      if (!(notificationsByAccount[ctx.accountId] ?? []).includes(id)) throw new HttpError(404, "Not found.");
      return { ok: true };
    },
  };
  return { service, calls };
}

function makeApp(service: CustomerService = notImplementedService) {
  const app = express();
  app.use(express.json());
  const files = multer({ storage: multer.memoryStorage() });
  app.use(
    "/api/v1",
    createCustomerRouter({
      repo,
      auth: AUTH,
      service,
      upload: { single: (field) => files.single(field), array: (field, max) => files.array(field, max) },
    }),
  );
  return app;
}

const token = (userId: string, accountId: string, o: Partial<TokenOptions> = {}) =>
  signCustomerToken({ userId, accountId }, { ...AUTH, ...o });
const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });

/** Sends a report the way the mobile app does: form fields plus a photo. */
function sendReport(
  app: express.Express,
  path: string,
  auth: Record<string, string>,
  fields: Record<string, string>,
  photo: { name: string; type: string } | null = { name: "photo.jpg", type: "image/jpeg" },
) {
  const req = request(app).post(`/api/v1${path}`).set(auth);
  for (const [key, value] of Object.entries(fields)) req.field(key, value);
  if (photo) req.attach("photo", Buffer.from("test"), { filename: photo.name, contentType: photo.type });
  return req;
}

const GPS = { latitude: "-12.8024", longitude: "28.2132", accuracyMetres: "4.6" };

const COMPLAINT = {
  category: "No water supply",
  subject: "No water since Monday",
  description: "There has been no water in our street since Monday morning.",
  contactNumber: "971234567",
};

describe("authentication: missing, invalid and expired tokens", () => {
  const app = makeApp(recordingService().service);

  it("no Authorization header -> 401", async () => {
    await request(app).get("/api/v1/account/bills").expect(401);
  });
  it("garbage token -> 401", async () => {
    await request(app).get("/api/v1/account/bills").set(bearer("not.a.jwt")).expect(401);
  });
  it("expired token -> 401", async () => {
    const expired = jwt.sign({ sub: "owner-a", acc: "acc-a", typ: "customer" }, AUTH.secret, {
      algorithm: "HS256", issuer: AUTH.issuer, audience: AUTH.audience, expiresIn: -10,
    });
    await request(app).get("/api/v1/account/bills").set(bearer(expired)).expect(401);
  });
  it("token signed with the wrong secret -> 401", async () => {
    await request(app).get("/api/v1/account/bills").set(bearer(token("owner-a", "acc-a", { secret: "attacker" }))).expect(401);
  });
  it("unsigned ('alg: none') token -> 401", async () => {
    const none = jwt.sign({ sub: "owner-a", acc: "acc-a", typ: "customer" }, "", { algorithm: "none", issuer: AUTH.issuer, audience: AUTH.audience });
    await request(app).get("/api/v1/account/bills").set(bearer(none)).expect(401);
  });
  it("wrong audience -> 401", async () => {
    await request(app).get("/api/v1/account/bills").set(bearer(token("owner-a", "acc-a", { audience: "somewhere-else" }))).expect(401);
  });
  it("a STAFF token is not accepted as a customer token (even with the customer secret)", async () => {
    const staff = jwt.sign({ sub: "owner-a", acc: "acc-a", typ: "staff" }, AUTH.secret, {
      algorithm: "HS256", issuer: AUTH.issuer, audience: AUTH.audience, expiresIn: 600,
    });
    await request(app).get("/api/v1/account/bills").set(bearer(staff)).expect(401);
  });
  it("a staff token signed with the staff secret -> 401", async () => {
    const staff = jwt.sign({ sub: "owner-a", acc: "acc-a", typ: "staff" }, STAFF_SECRET, { algorithm: "HS256", expiresIn: 600 });
    await request(app).get("/api/v1/account/bills").set(bearer(staff)).expect(401);
  });
  it("a token with no 'customer' type claim -> 401", async () => {
    const untyped = jwt.sign({ sub: "owner-a", acc: "acc-a" }, AUTH.secret, {
      algorithm: "HS256", issuer: AUTH.issuer, audience: AUTH.audience, expiresIn: 600,
    });
    await request(app).get("/api/v1/account/bills").set(bearer(untyped)).expect(401);
  });
  it("a valid token whose account link was removed -> 401", async () => {
    await request(app).get("/api/v1/account/bills").set(bearer(token("owner-a", "acc-b"))).expect(401);
  });
});

describe("membership status", () => {
  const app = makeApp(recordingService().service);
  it("revoked member -> 403", async () => {
    await request(app).get("/api/v1/account/bills").set(bearer(token("revoked-a", "acc-a"))).expect(403);
  });
  it("pending member -> 403 on every kind of route", async () => {
    const t = bearer(token("pending-a", "acc-a"));
    await request(app).get("/api/v1/account/bills").set(t).expect(403);
    await request(app).get("/api/v1/auth/me").set(t).expect(403);
    await request(app).post("/api/v1/complaints").set(t).send(COMPLAINT).expect(403);
  });
});

describe("owner and tenant permissions", () => {
  const { service, calls } = recordingService();
  const app = makeApp(service);
  const owner = bearer(token("owner-a", "acc-a"));
  const tenant = bearer(token("tenant-a", "acc-a"));

  it("owner can read and write", async () => {
    await request(app).get("/api/v1/account/bills").set(owner).expect(200);
    await request(app).post("/api/v1/payments").set(owner).send({ amount: 50, method: "airtel", kind: "bill", payerNumber: "971234567" }).expect(200);
    await request(app).post("/api/v1/account/profile").set(owner).send({ email: "a@b.co", address: "Plot 1, Kitwe" }).expect(200);
  });
  it("tenant can read account information", async () => {
    const r = await request(app).get("/api/v1/account/bills").set(tenant).expect(200);
    expect(r.body.accountId).toBe("acc-a");
  });
  it("tenant can submit a complaint", async () => {
    await request(app).post("/api/v1/complaints").set(tenant).send(COMPLAINT).expect(200);
  });
  it("tenant CANNOT pay, change contact details, change the phone, or apply", async () => {
    const before = calls.length;
    await request(app).post("/api/v1/payments").set(tenant).send({ amount: 50, method: "mtn", kind: "bill", payerNumber: "961234567" }).expect(403);
    await request(app).post("/api/v1/account/profile").set(tenant).send({ email: "", address: "Plot 9, Kitwe" }).expect(403);
    await request(app).post("/api/v1/account/profile/phone/otp").set(tenant).send({ phone: "971234567" }).expect(403);
    await request(app).post("/api/v1/applications").set(tenant).send({}).expect(403);
    expect(calls.length).toBe(before); // the service was never reached
  });
});

describe("one customer can never reach another customer's data", () => {
  const { service, calls } = recordingService();
  const app = makeApp(service);
  const ownerA = bearer(token("owner-a", "acc-a"));

  it("the account always comes from the token, not the request", async () => {
    await request(app).get("/api/v1/account/bills").set(ownerA).expect(200);
    expect(calls.at(-1)?.ctx.accountId).toBe("acc-a");
  });
  it("asking for another account in the query -> 403", async () => {
    await request(app).get("/api/v1/account/bills?accountId=acc-b").set(ownerA).expect(403);
    await request(app).get("/api/v1/account/bills?accountNumber=NW-B-002").set(ownerA).expect(403);
  });
  it("naming another account in the body -> 403", async () => {
    await request(app).post("/api/v1/complaints").set(ownerA).send({ ...COMPLAINT, accountNumber: "NW-B-002" }).expect(403);
    await request(app).post("/api/v1/payments").set(ownerA).send({ amount: 10, method: "bank", kind: "bill", accountId: "acc-b" }).expect(403);
  });
  it("naming your OWN account is fine", async () => {
    await request(app).get("/api/v1/account/bills?accountNumber=nw-a-001").set(ownerA).expect(200);
  });
  it("another account's notification id is not found (service is scoped by the session)", async () => {
    await request(app).post("/api/v1/notifications/n-b1/read").set(ownerA).expect(404);
    await request(app).post("/api/v1/notifications/n-a1/read").set(ownerA).expect(200);
  });
  it("account B's owner cannot use account A's token details", async () => {
    await request(app).get("/api/v1/account/bills").set(bearer(token("owner-b", "acc-a"))).expect(401);
  });
});

describe("sensitive actions and failures", () => {
  const app = makeApp(recordingService().service);
  const owner = bearer(token("owner-a", "acc-a"));

  it("wrong OTP code -> 422 INVALID_CODE (never 401, which would sign the user out)", async () => {
    const r = await request(app).post("/api/v1/account/profile/phone/verify").set(owner).send({ phone: "971234567", code: "000000" });
    expect(r.status).toBe(422);
    expect(r.body.code).toBe("INVALID_CODE");
  });
  it("a malformed code is rejected by validation (400)", async () => {
    await request(app).post("/api/v1/account/profile/phone/verify").set(owner).send({ phone: "971234567", code: "12" }).expect(400);
  });
  it("a correct code works (the real service decides, no hardcoded demo code in the router)", async () => {
    await request(app).post("/api/v1/account/profile/phone/verify").set(owner).send({ phone: "971234567", code: "123456" }).expect(200);
  });
  it("every network can pay, including the newer 05x numbers", async () => {
    for (const [method, payerNumber] of [["mtn", "561234567"], ["airtel", "571234567"], ["zamtel", "951234567"], ["zamtel", "551234567"]]) {
      await request(app).post("/api/v1/payments").set(owner).send({ amount: 50, method, kind: "bill", payerNumber }).expect(200);
    }
    await request(app).post("/api/v1/payments").set(owner).send({ amount: 50, method: "other", kind: "bill" }).expect(400);
  });
  it("validation: negative payment amount -> 400", async () => {
    await request(app).post("/api/v1/payments").set(owner).send({ amount: -5, method: "mtn", kind: "bill" }).expect(400);
  });
});

describe("features without a backend never pretend to work", () => {
  const app = makeApp(); // default service: nothing implemented
  const owner = bearer(token("owner-a", "acc-a"));

  it("payments answer 501 'not available', not success", async () => {
    const r = await request(app).post("/api/v1/payments").set(owner).send({ amount: 50, method: "mtn", kind: "bill", payerNumber: "961234567" });
    expect(r.status).toBe(501);
    expect(r.body.code).toBe("NOT_AVAILABLE");
  });
  it("complaints, bills and notifications also answer 501", async () => {
    await request(app).post("/api/v1/complaints").set(owner).send(COMPLAINT).expect(501);
    await request(app).get("/api/v1/account/bills").set(owner).expect(501);
    await request(app).get("/api/v1/notifications").set(owner).expect(501);
  });
  it("authorization still runs first: no token -> 401, not 501", async () => {
    await request(app).get("/api/v1/account/bills").expect(401);
  });
});

describe("sewer reports", () => {
  const { service, calls } = recordingService();
  const app = makeApp(service);
  const ownerA = bearer(token("owner-a", "acc-a"));
  const SEWER = {
    problemType: "Blocked sewer line",
    location: "Corner of Mapepe Road, Kanyama",
    description: "The sewer is blocked and smells bad.",
    contactNumber: "971234567",
    overflowing: "true",
    ...GPS,
  };

  it("owner and tenant can report a sewer problem; the account comes from the session", async () => {
    await sendReport(app, "/sewer-reports", ownerA, SEWER).expect(200);
    await sendReport(app, "/sewer-reports", bearer(token("tenant-a", "acc-a")), SEWER).expect(200);
    const last = calls.filter((c) => c.method === "createSewerReport").at(-1);
    expect(last?.ctx.accountId).toBe("acc-a");
    expect(last?.input).toMatchObject({ overflowing: true, latitude: -12.8024, longitude: 28.2132, accuracyMetres: 4.6 });
  });
  it("no token -> 401, pending or revoked member -> 403", async () => {
    await request(app).post("/api/v1/sewer-reports").send(SEWER).expect(401);
    await request(app).post("/api/v1/sewer-reports").set(bearer(token("pending-a", "acc-a"))).send(SEWER).expect(403);
    await request(app).post("/api/v1/sewer-reports").set(bearer(token("revoked-a", "acc-a"))).send(SEWER).expect(403);
  });
  it("naming another account -> 403", async () => {
    await sendReport(app, "/sewer-reports", ownerA, { ...SEWER, accountNumber: "NW-B-002" }).expect(403);
  });
  it("validation: missing overflowing answer or bad phone -> 400", async () => {
    const { overflowing: _omit, ...withoutAnswer } = SEWER;
    await sendReport(app, "/sewer-reports", ownerA, withoutAnswer).expect(400);
    await sendReport(app, "/sewer-reports", ownerA, { ...SEWER, contactNumber: "123" }).expect(400);
  });
  it("without a backend it answers 501, not success", async () => {
    const r = await sendReport(makeApp(), "/sewer-reports", ownerA, SEWER);
    expect(r.status).toBe(501);
    expect(r.body.code).toBe("NOT_AVAILABLE");
  });
});

describe("location and photo", () => {
  const { service, calls } = recordingService();
  const app = makeApp(service);
  const owner = bearer(token("owner-a", "acc-a"));
  const LEAK = {
    leakType: "Burst main pipe",
    location: "Near the market, Kitwe",
    description: "Water is flowing onto the road.",
    contactNumber: "971234567",
    ...GPS,
  };

  it("a leak report with GPS and a photo is accepted", async () => {
    await sendReport(app, "/leak-reports", owner, LEAK).expect(200);
    expect(calls.at(-1)?.input).toMatchObject({ latitude: -12.8024, longitude: 28.2132 });
  });
  it("leak and sewer reports need a photo", async () => {
    const r = await sendReport(app, "/leak-reports", owner, LEAK, null).expect(400);
    expect(r.body.code).toBe("PHOTO_REQUIRED");
  });
  it("the attachment must be an image", async () => {
    await sendReport(app, "/leak-reports", owner, LEAK, { name: "x.pdf", type: "application/pdf" }).expect(400);
  });
  it("missing, empty, impossible or inaccurate GPS -> 400", async () => {
    const { latitude: _omit, ...noLatitude } = LEAK;
    await sendReport(app, "/leak-reports", owner, noLatitude).expect(400);
    await sendReport(app, "/leak-reports", owner, { ...LEAK, latitude: "" }).expect(400);
    await sendReport(app, "/leak-reports", owner, { ...LEAK, longitude: "200" }).expect(400);
    await sendReport(app, "/leak-reports", owner, { ...LEAK, accuracyMetres: "51" }).expect(400);
  });
  it("a complaint works with or without a photo", async () => {
    await sendReport(app, "/complaints", owner, COMPLAINT).expect(200);
    await sendReport(app, "/complaints", owner, COMPLAINT, null).expect(200);
  });
});
