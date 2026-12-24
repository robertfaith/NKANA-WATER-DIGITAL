import crypto from "crypto";
import { query } from "../config/database";
import { env } from "../config/env";
import { HttpError } from "../types/errors";

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

const hashCode = (accountId: string, phone: string, code: string) =>
  crypto.createHmac("sha256", env.otpSecret).update(`${accountId}:${phone}:${code}`).digest("hex");

/** Create a new OTP (invalidating older ones) and return the plain code to SMS. */
export async function issueOtp(accountId: string, phone: string, method: string): Promise<string> {
  const [last] = await query<{ created_at: Date }>(
    `SELECT created_at FROM otps WHERE account_id=$1 AND phone=$2 ORDER BY created_at DESC LIMIT 1`,
    [accountId, phone],
  );
  if (last && Date.now() - new Date(last.created_at).getTime() < RESEND_COOLDOWN_MS) {
    throw new HttpError(429, "Please wait a minute before requesting another code.");
  }

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");

  await query(
    `UPDATE otps SET consumed_at = now() WHERE account_id=$1 AND phone=$2 AND consumed_at IS NULL`,
    [accountId, phone],
  );
  await query(
    `INSERT INTO otps (account_id, phone, method, code_hash, expires_at)
     VALUES ($1,$2,$3,$4,$5)`,
    [accountId, phone, method, hashCode(accountId, phone, code), new Date(Date.now() + OTP_TTL_MS)],
  );
  return code;
}

/** Returns true once, for a correct, unexpired, unused code. */
export async function checkOtp(
  accountId: string,
  phone: string,
  method: string,
  code: string,
): Promise<boolean> {
  const [otp] = await query<{ id: string; code_hash: string }>(
    `SELECT id, code_hash FROM otps
     WHERE account_id=$1 AND phone=$2 AND method=$3
       AND consumed_at IS NULL AND expires_at > now()
     ORDER BY created_at DESC LIMIT 1`,
    [accountId, phone, method],
  );
  if (!otp) return false;

  const [updated] = await query<{ attempts: number }>(
    `UPDATE otps SET attempts = attempts + 1 WHERE id=$1 RETURNING attempts`,
    [otp.id],
  );
  if (updated.attempts > MAX_ATTEMPTS) return false;

  const expected = Buffer.from(otp.code_hash, "hex");
  const actual = Buffer.from(hashCode(accountId, phone, code), "hex");
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    if (env.nodeEnv !== "production") {
      console.warn(
        `[DEV OTP] mismatch for account ${accountId}, phone ${phone}, method ${method}.`,
      );
    }
    return false;
  }

  // Single use: only one concurrent request can consume it.
  const consumed = await query(
    `UPDATE otps SET consumed_at = now() WHERE id=$1 AND consumed_at IS NULL RETURNING id`,
    [otp.id],
  );
  return consumed.length === 1;
}
