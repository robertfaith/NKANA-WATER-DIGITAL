import { NextFunction, Request, RequestHandler, Response } from "express";
import { isAllowed, Operation } from "./permissions";
import { TokenOptions, verifyCustomerToken } from "./tokens";
import { CustomerRequest, HttpError, MembershipRepo } from "./types";

const bearer = (req: Request): string | null => {
  const h = req.headers.authorization;
  return h && h.startsWith("Bearer ") ? h.slice(7).trim() || null : null;
};

export function requireCustomer(deps: { repo: MembershipRepo; auth: TokenOptions }): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const token = bearer(req);
      if (!token) throw new HttpError(401, "Not authenticated.");

      let claims;
      try {
        claims = verifyCustomerToken(token, deps.auth);
      } catch {
        throw new HttpError(401, "Your session has expired or is not valid. Please sign in again.");
      }

      const membership = await deps.repo.findMembership(claims.sub, claims.acc);
      if (!membership) throw new HttpError(401, "Your session is no longer valid. Please sign in again.");
      if (membership.status !== "active") throw new HttpError(403, "Your access to this account is not active.");

      (req as CustomerRequest).customer = {
        userId: claims.sub,
        accountId: claims.acc,
        accountNumber: membership.accountNumber,
        role: membership.role,
      };
      next();
    } catch (e) {
      next(e);
    }
  };
}

export const can =
  (op: Operation): RequestHandler =>
  (req, _res, next) => {
    const ctx = (req as CustomerRequest).customer;
    if (!ctx) return next(new HttpError(401, "Not authenticated."));
    if (!isAllowed(op, ctx.role)) return next(new HttpError(403, "Only the account owner can do this."));
    next();
  };

const ACCOUNT_KEYS = ["accountId", "accountNumber", "account", "customerId"];

export const rejectForeignAccount: RequestHandler = (req, _res, next) => {
  const ctx = (req as CustomerRequest).customer;
  if (!ctx) return next(new HttpError(401, "Not authenticated."));

  const sources: unknown[] = [req.params, req.query, req.body];
  for (const source of sources) {
    if (!source || typeof source !== "object") continue;
    for (const key of ACCOUNT_KEYS) {
      const value = (source as Record<string, unknown>)[key];
      if (value === undefined || value === null || value === "") continue;
      const same =
        typeof value === "string" &&
        (value === ctx.accountId || value.toUpperCase() === ctx.accountNumber.toUpperCase());
      if (!same) return next(new HttpError(403, "You do not have access to that account."));
    }
  }
  next();
};
