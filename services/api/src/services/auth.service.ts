import jwt, { SignOptions } from "jsonwebtoken";
import { PoolClient } from "pg";
import { query, withTx } from "../config/database";
import { env } from "../config/env";
import { AccessMethod, OtpInput, VerifyResult } from "../types/auth";
import { HttpError } from "../types/errors";
import { checkOtp, issueOtp } from "./otp.service";
import { maskPhone, toE164 } from "./phone";
import { sendSms } from "./sms.service";

interface AccountRow {
  id: string;
  account_number: string;
}

async function findAccount(idOrMeter: string): Promise<AccountRow | undefined> {
  const [row] = await query<AccountRow>(
    `SELECT id, account_number FROM accounts WHERE account_number=$1 OR meter_number=$1 LIMIT 1`,
    [idOrMeter.trim().toUpperCase()],
  );
  return row;
}

async function getOwnerPhone(accountId: string): Promise<string | null> {
  const [row] = await query<{ phone: string }>(
    `SELECT u.phone FROM account_users au JOIN users u ON u.id = au.user_id
     WHERE au.account_id=$1 AND au.role='owner' AND au.status='active' LIMIT 1`,
    [accountId],
  );
  return row?.phone ?? null;
}

/** Which number receives / owns the OTP for this request. Decided by the server. */
async function resolveTargetPhone(account: AccountRow, method: AccessMethod, phone?: string) {
  if (method === "registered") {
    const owner = await getOwnerPhone(account.id);
    if (!owner) throw new HttpError(400, "No mobile number is registered on this account.");
    return owner;
  }
  if (!phone) throw new HttpError(400, "Mobile number is required.");
  return toE164(phone);
}

function signToken(userId: string, accountId: string) {
  return jwt.sign({ sub: userId, acc: accountId, typ: "customer" }, env.jwtSecret, {
    issuer: env.customerJwtIssuer,
    audience: env.customerJwtAudience,
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  });
}

/* ------------------------------ Public API ------------------------------ */

export async function lookupAccount(meterOrAccount: string) {
  const account = await findAccount(meterOrAccount);
  if (!account) throw new HttpError(404, "We could not find that account.");
  const owner = await getOwnerPhone(account.id);
  return {
    accountNumber: account.account_number,
    maskedPhone: owner ? maskPhone(owner) : null,
  };
}

export async function requestOtp(input: OtpInput) {
  const account = await findAccount(input.accountNumber);
  if (!account) throw new HttpError(404, "We could not find that account.");

  const target = await resolveTargetPhone(account, input.method, input.phone);
  const code = await issueOtp(account.id, target, input.method);
  await sendSms(target, `Nkana Water: your code is ${code}. It expires in 5 minutes. Never share it.`);
}

export async function verifyOtp(input: OtpInput & { code: string }): Promise<VerifyResult> {
  const account = await findAccount(input.accountNumber);
  if (!account) throw new HttpError(401, "Invalid or expired code.");

  const target = await resolveTargetPhone(account, input.method, input.phone);
  const ok = await checkOtp(account.id, target, input.method, input.code);
  if (!ok) throw new HttpError(401, "Invalid or expired code.");

  return withTx(async (c: PoolClient) => {
    const [user] = await query<{ id: string }>(
      `INSERT INTO users (phone) VALUES ($1)
       ON CONFLICT (phone) DO UPDATE SET phone = EXCLUDED.phone RETURNING id`,
      [target],
      c,
    );

    const approved = (): VerifyResult => ({
      status: "approved",
      token: signToken(user.id, account.id),
      user: { id: user.id, phone: target },
      account: { accountNumber: account.account_number },
    });

    const [membership] = await query<{ status: string }>(
      `SELECT status FROM account_users WHERE account_id=$1 AND user_id=$2`,
      [account.id, user.id],
      c,
    );

    if (membership?.status === "revoked") {
      throw new HttpError(403, "Access to this account has been revoked.");
    }
    if (membership?.status === "active") return approved();
    if (input.method === "registered") {
      throw new HttpError(403, "This number is not allowed to access the account.");
    }

    if (input.method === "update") {
      const owners = await query(
        `SELECT 1 FROM account_users WHERE account_id=$1 AND role='owner' AND status='active'`,
        [account.id],
        c,
      );
      if (owners.length === 0) {
        // Account has no registered number yet: first verified number becomes the owner.
        // PRODUCTION: also require proof of ownership (bill amount, ID, staff check)
        // so a stranger cannot claim someone else's account number.
        await query(
          `INSERT INTO account_users (account_id, user_id, role, status)
           VALUES ($1,$2,'owner','active')
           ON CONFLICT (account_id, user_id) DO UPDATE SET role='owner', status='active'`,
          [account.id, user.id],
          c,
        );
        return approved();
      }
      // Changing an existing owner's number needs staff approval.
      await query(
        `INSERT INTO account_users (account_id, user_id, role, status)
         VALUES ($1,$2,'owner','pending') ON CONFLICT DO NOTHING`,
        [account.id, user.id],
        c,
      );
      return { status: "pending" };
    }

    // tenant: needs approval from the account owner / staff
    await query(
      `INSERT INTO account_users (account_id, user_id, role, status)
       VALUES ($1,$2,'tenant','pending') ON CONFLICT DO NOTHING`,
      [account.id, user.id],
      c,
    );
    return { status: "pending" };
  });
}

export async function getProfile(userId: string, accountId: string) {
  const [row] = await query<{
    account_number: string;
    customer_name: string;
    balance: string;
    phone: string;
    role: string;
  }>(
    `SELECT a.account_number, a.customer_name, a.balance, u.phone, au.role
     FROM account_users au
     JOIN accounts a ON a.id = au.account_id
     JOIN users u ON u.id = au.user_id
     WHERE au.account_id=$1 AND au.user_id=$2 AND au.status='active'`,
    [accountId, userId],
  );
  if (!row) throw new HttpError(401, "Session no longer valid.");
  return {
    userId,
    accountNumber: row.account_number,
    customerName: row.customer_name,
    balance: Number(row.balance),
    phone: row.phone,
    role: row.role,
  };
}
