import cors from "cors";
import express from "express";
import helmet from "helmet";
import multer from "multer";
import { env } from "./config/env";
import { query } from "./config/database";
import { createCustomerRouter, MembershipRepo, notImplementedService } from "./customer";
import { errorHandler, notFound } from "./middleware/errorHandler";
import authRoutes from "./routes/auth.routes";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10kb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const membershipRepo: MembershipRepo = {
  async findMembership(userId, accountId) {
    const [row] = await query<{ role: string; status: string; account_number: string }>(
      `SELECT au.role, au.status, a.account_number
       FROM account_users au
       JOIN accounts a ON a.id = au.account_id
       WHERE au.account_id=$1 AND au.user_id=$2`,
      [accountId, userId],
    );
    if (!row) return null;
    const role = row.role === "owner" || row.role === "tenant" ? row.role : null;
    const status = row.status === "active" || row.status === "pending" || row.status === "revoked" ? row.status : null;
    if (!role || !status) throw new Error("Invalid account membership row.");
    return { role, status, accountNumber: row.account_number };
  },
};

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/v1/auth", authRoutes);
app.use(
  "/api/v1",
  createCustomerRouter({
    repo: membershipRepo,
    auth: {
      secret: env.jwtSecret,
      issuer: env.customerJwtIssuer,
      audience: env.customerJwtAudience,
    },
    service: notImplementedService,
    upload: {
      single: (field) => upload.single(field),
      array: (field, max) => upload.array(field, max),
    },
  }),
);

app.use(notFound);
app.use(errorHandler);

// 0.0.0.0 so a real phone on the same Wi-Fi can reach it
app.listen(env.port, "0.0.0.0", () => {
  console.log(`Nkana Water API running on port ${env.port}`);
});
