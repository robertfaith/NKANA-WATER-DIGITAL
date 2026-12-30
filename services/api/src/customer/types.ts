import { Request } from "express";

export type Role = "owner" | "tenant";
export type MembershipStatus = "active" | "pending" | "revoked";

export interface Membership {
  role: Role;
  status: MembershipStatus;
  accountNumber: string;
}

export interface MembershipRepo {
  findMembership(userId: string, accountId: string): Promise<Membership | null>;
}

export interface CustomerContext {
  userId: string;
  accountId: string;
  accountNumber: string;
  role: Role;
}

export interface CustomerRequest extends Request {
  customer?: CustomerContext;
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export class NotImplementedError extends Error {
  constructor(feature: string) {
    super(`${feature} is not available yet.`);
  }
}
