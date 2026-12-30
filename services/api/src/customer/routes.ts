import { NextFunction, Request, RequestHandler, Response, Router } from "express";
import { ZodError, ZodType, ZodTypeDef } from "zod";
import { can, rejectForeignAccount, requireCustomer } from "./guards";
import { Operation } from "./permissions";
import {
  applicationBody,
  complaintBody,
  consumptionQuery,
  contactBody,
  leakBody,
  notificationPrefBody,
  paymentBody,
  sewerBody,
  phoneOtpBody,
  phoneVerifyBody,
} from "./schemas";
import { CustomerService } from "./service";
import { TokenOptions } from "./tokens";
import { CustomerContext, CustomerRequest, HttpError, MembershipRepo, NotImplementedError } from "./types";

export interface CustomerRouterDeps {
  repo: MembershipRepo;
  auth: TokenOptions;
  service: CustomerService;
  /** multer-compatible helpers for multipart routes (leak photo, application documents). */
  upload?: {
    single: (field: string) => RequestHandler;
    array: (field: string, max: number) => RequestHandler;
  };
}

const passthrough: RequestHandler = (_req, _res, next) => next();

const filesOf = (req: Request): unknown[] => {
  const r = req as Request & { file?: unknown; files?: unknown };
  if (Array.isArray(r.files)) return r.files;
  return r.file ? [r.file] : [];
};

/** Checks the uploaded photo. Leak and sewer reports must have one; for complaints it is optional. */
const photosOf = (req: Request, required: boolean): unknown[] => {
  const files = filesOf(req);
  if (required && files.length === 0) throw new HttpError(400, "Add a photo of the problem.", "PHOTO_REQUIRED");
  const isImage = (f: unknown) => String((f as { mimetype?: unknown }).mimetype ?? "").startsWith("image/");
  if (!files.every(isImage)) throw new HttpError(400, "The attachment must be a photo.", "PHOTO_INVALID");
  return files;
};

/** Mounted by the app under its API prefix, e.g. app.use("/api/v1", createCustomerRouter(...)). */
export function createCustomerRouter(deps: CustomerRouterDeps): Router {
  const { service } = deps;
  const router = Router();
  const authenticate = requireCustomer({ repo: deps.repo, auth: deps.auth });

  /** authenticate -> role check -> reject foreign account ids -> handler(ctx) */
  const route = (op: Operation, ...handlers: RequestHandler[]) => [authenticate, can(op), rejectForeignAccount, ...handlers];

  const run =
    (fn: (ctx: CustomerContext, req: Request) => Promise<unknown>): RequestHandler =>
    async (req, res, next) => {
      try {
        res.json(await fn((req as CustomerRequest).customer as CustomerContext, req));
      } catch (e) {
        next(e);
      }
    };
  const parse = <T>(schema: ZodType<T, ZodTypeDef, unknown>, data: unknown): T => schema.parse(data);

  /* ------------------------------- read ------------------------------- */
  router.get("/auth/me", ...route("account:read", run((ctx) => service.getMe(ctx))));
  router.get("/account/profile", ...route("account:read", run((ctx) => service.getProfile(ctx))));
  router.get("/account/dashboard", ...route("account:read", run((ctx) => service.getDashboard(ctx))));
  router.get("/account/bills", ...route("account:read", run((ctx) => service.getBills(ctx))));
  router.get("/account/transactions", ...route("account:read", run((ctx) => service.getTransactions(ctx))));
  router.get(
    "/account/consumption",
    ...route(
      "account:read",
      run((ctx, req) => {
        const q = parse(consumptionQuery, req.query);
        return service.getConsumption(ctx, { period: q.period, offset: q.offset ?? 0 });
      }),
    ),
  );

  /* --------------------------- profile (owner) ------------------------- */
  router.post("/account/profile", ...route("profile:update", run((ctx, req) => service.updateContact(ctx, parse(contactBody, req.body)))));
  router.post(
    "/account/profile/phone/otp",
    ...route("profile:update", run((ctx, req) => service.requestPhoneChangeOtp(ctx, parse(phoneOtpBody, req.body)))),
  );
  router.post(
    "/account/profile/phone/verify",
    ...route("profile:update", run((ctx, req) => service.confirmPhoneChange(ctx, parse(phoneVerifyBody, req.body)))),
  );

  /* ----------------------------- payments (owner) ---------------------- */
  router.post("/payments", ...route("payments:create", run((ctx, req) => service.createPayment(ctx, parse(paymentBody, req.body)))));

  /* ----------------------------- notifications ------------------------- */
  router.get("/notifications", ...route("notifications:manage", run((ctx) => service.listNotifications(ctx))));
  router.post("/notifications/read-all", ...route("notifications:manage", run((ctx) => service.markAllNotificationsRead(ctx))));
  router.post(
    "/notifications/preferences",
    ...route("notifications:manage", run((ctx, req) => service.setNotificationPreference(ctx, parse(notificationPrefBody, req.body)))),
  );
  router.post("/notifications/:id/read", ...route("notifications:manage", run((ctx, req) => service.markNotificationRead(ctx, String(req.params.id)))));
  router.post("/notifications/:id/delete", ...route("notifications:manage", run((ctx, req) => service.deleteNotification(ctx, String(req.params.id)))));
  router.post("/notifications/:id/restore", ...route("notifications:manage", run((ctx, req) => service.restoreNotification(ctx, String(req.params.id)))));

  /* ------------------------ requests and applications ------------------ */
  router.post(
    "/complaints",
    authenticate,
    can("complaints:create"),
    deps.upload?.single("photo") ?? passthrough,
    rejectForeignAccount,
    run((ctx, req) => service.createComplaint(ctx, parse(complaintBody, req.body), photosOf(req, false))),
  );

  router.post(
    "/leak-reports",
    authenticate,
    can("leaks:create"),
    deps.upload?.single("photo") ?? passthrough,
    rejectForeignAccount,
    run((ctx, req) => service.createLeakReport(ctx, parse(leakBody, req.body), photosOf(req, true))),
  );

  router.post(
    "/sewer-reports",
    authenticate,
    can("sewer:create"),
    deps.upload?.single("photo") ?? passthrough,
    rejectForeignAccount,
    run((ctx, req) => service.createSewerReport(ctx, parse(sewerBody, req.body), photosOf(req, true))),
  );

  router.post(
    "/applications",
    authenticate,
    can("applications:create"),
    deps.upload?.array("documents", 3) ?? passthrough,
    rejectForeignAccount,
    run((ctx, req) => service.createApplication(ctx, parse(applicationBody, req.body), filesOf(req))),
  );

  router.use(customerErrorHandler);
  return router;
}

/** Consistent JSON errors. Invalid codes must use 4xx other than 401 so the app does not sign the user out. */
export function customerErrorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, ...(err.code ? { code: err.code } : {}) });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ message: err.issues[0]?.message ?? "Invalid request.", code: "VALIDATION" });
  }
  if (err instanceof NotImplementedError) {
    return res.status(501).json({ message: err.message, code: "NOT_AVAILABLE" });
  }
  console.error("Unhandled customer API error:", err instanceof Error ? err.message : "unknown error");
  res.status(500).json({ message: "Something went wrong. Please try again." });
}
