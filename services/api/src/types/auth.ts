import { Request } from "express";

export type AccessMethod = "registered" | "update" | "tenant";

export interface OtpInput {
  accountNumber: string;
  method: AccessMethod;
  phone?: string; // 9 digits, only for "update" and "tenant"
}

export type VerifyResult =
  | {
      status: "approved";
      token: string;
      user: { id: string; phone: string };
      account: { accountNumber: string };
    }
  | { status: "pending" };

export interface AuthedRequest extends Request {
  auth?: { userId: string; accountId: string };
}
