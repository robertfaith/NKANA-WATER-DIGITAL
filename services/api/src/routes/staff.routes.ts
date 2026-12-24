import { scryptSync, timingSafeEqual } from "crypto";
import { Router } from "express";
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { query } from "../config/database";

const router = Router();

function passwordHash(password: string) {
  const salt = "nkana-water-demo";
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

export async function ensureDemoStaff() {
  await query(
    `INSERT INTO departments (name) VALUES ('Customer Service')
     ON CONFLICT (name) DO NOTHING`,
  );
  await query(
    `INSERT INTO staff (staff_id, full_name, email, department_id, role, password_hash)
     SELECT 'NW-0001', 'Demo Staff', 'demo@nkana.local', d.id, 'admin', $1
     FROM departments d WHERE d.name='Customer Service'
     ON CONFLICT (staff_id) DO UPDATE SET password_hash=EXCLUDED.password_hash`,
    [passwordHash("Password123!")],
  );
}

router.post("/auth/login", async (req, res, next) => {
  try {
    const staffId = String(req.body?.staffId ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!staffId || !password) {
      res.status(400).json({ message: "Enter your staff ID and password." });
      return;
    }

    const [staff] = await query<{
      id: string;
      staff_id: string;
      full_name: string;
      role: string;
      password_hash: string;
      is_active: boolean;
    }>(
      `SELECT id, staff_id, full_name, role, password_hash, is_active
       FROM staff WHERE staff_id=$1 LIMIT 1`,
      [staffId],
    );
    if (!staff || !staff.is_active || !verifyPassword(password, staff.password_hash)) {
      res.status(401).json({ message: "Invalid staff ID or password." });
      return;
    }

    const token = jwt.sign(
      { kind: "staff", staffId: staff.staff_id, role: staff.role },
      env.jwtSecret,
      { subject: staff.id, expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"] },
    );
    res.json({
      token,
      staff: { id: staff.id, staffId: staff.staff_id, fullName: staff.full_name, role: staff.role },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
