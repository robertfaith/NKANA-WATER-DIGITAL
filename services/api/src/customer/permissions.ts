import { Role } from "./types";

/**
 * One place that says who may do what. Change it here, not in the routes.
 * ASSUMPTION to confirm with Nkana Water: tenants can read account information and
 * raise complaints and leak reports, but only the owner can spend money, change
 * contact details or submit applications.
 */
export const POLICY = {
  "account:read": ["owner", "tenant"],
  "notifications:manage": ["owner", "tenant"],
  "complaints:create": ["owner", "tenant"],
  "leaks:create": ["owner", "tenant"],
  "sewer:create": ["owner", "tenant"],
  "payments:create": ["owner"],
  "profile:update": ["owner"],
  "applications:create": ["owner"],
} as const satisfies Record<string, readonly Role[]>;

export type Operation = keyof typeof POLICY;

export const isAllowed = (op: Operation, role: Role) => (POLICY[op] as readonly Role[]).includes(role);
