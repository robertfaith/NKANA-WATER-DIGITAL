import type { UserRole } from "../config/sidebarConfig";

export interface AuthUser {
  staffName: string;
  staffId: string;
  /** Demo/development sign-in email. */
  email?: string;
  userRole: UserRole;
  /** Id in the complaints staff list, for people who handle complaints. Used by "Assigned to Me". */
  staffRecordId?: string;
  /** Branch this person manages or works in. Branch managers only see their own branch. */
  branch?: string;
}

export interface LoginCredentials {
  staffId: string;
  password: string;
  rememberMe: boolean;
}

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

/** What ProtectedRoute stores so the user returns to the page they asked for after signing in. */
export interface RedirectState {
  from?: { pathname: string; search?: string };
}
