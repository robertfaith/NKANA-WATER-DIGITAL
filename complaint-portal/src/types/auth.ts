import type { UserRole } from "../config/sidebarConfig";

export interface AuthUser {
  staffName: string;
  staffId: string;
  /** Demo/development sign-in email. */
  email?: string;
  userRole: UserRole;
  /** Id in the complaints staff list, for people who handle complaints. Used by "Assigned to Me". */
  staffRecordId?: string;
  /** True after signing in with a temporary password. Nothing opens until it is changed. */
  mustChangePassword?: boolean;
  /** Branch this person manages or works in. Branch managers only see their own branch. */
  branch?: string;
}

export interface LoginCredentials {
  staffId: string;
  password: string;
  rememberMe: boolean;
}

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";
