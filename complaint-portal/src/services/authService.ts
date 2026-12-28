// MOCK authentication, for development only.
//
// There is no backend yet, so this accepts the demo staff IDs below with ANY non-empty
// password and keeps the session in the browser. It refuses to run in a production build,
// so a fake sign-in can never go live by accident.
//
// To connect the real backend, keep these function signatures and replace the bodies with API calls.
// Real sessions should use httpOnly, Secure, SameSite cookies set by the server, never tokens in
// localStorage, and the server must check passwords, throttle attempts and enforce roles.
import { roleLabels } from "../config/sidebarConfig";
import type { AuthUser, LoginCredentials } from "../types/auth";

export const SESSION_STORAGE_KEY = "nkana.session";

const SESSION_HOURS = 8;
const REMEMBER_DAYS = 7;

export interface Session {
  user: AuthUser;
  expiresAt: number;
}

export type RestoreResult =
  | { status: "active"; session: Session }
  | { status: "expired" }
  | { status: "none" };

const demoAccounts: AuthUser[] = [
  { staffId: "NW-0001", staffName: "Robert Mumba", userRole: "SYSTEM_ADMIN" },
  { staffId: "NW-0002", staffName: "Mwansa Chileshe", userRole: "CUSTOMER_SERVICE", staffRecordId: "stf-1" },
  { staffId: "NW-0003", staffName: "Chanda Mulenga", userRole: "DEPARTMENT_SUPERVISOR", staffRecordId: "stf-2" },
  { staffId: "NW-0004", staffName: "Natasha Phiri", userRole: "TECHNICAL_OFFICER", staffRecordId: "stf-3" },
  { staffId: "NW-0005", staffName: "Joseph Zulu", userRole: "BILLING_OFFICER", staffRecordId: "stf-4" },
  { staffId: "NW-0006", staffName: "Grace Banda", userRole: "MANAGEMENT" },
  { staffId: "NW-0007", staffName: "Bwalya Kasonde", userRole: "BRANCH_MANAGER", branch: "North Branch" },
];

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

function isValidSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Partial<Session>;

  return (
    typeof session.expiresAt === "number" &&
    typeof session.user === "object" &&
    session.user !== null &&
    typeof session.user.staffName === "string" &&
    typeof session.user.staffId === "string" &&
    typeof session.user.userRole === "string" &&
    session.user.userRole in roleLabels
  );
}

function clearStoredSession() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  sessionStorage.removeItem(SESSION_STORAGE_KEY);
}

/** "Remember me" keeps the session across browser restarts; otherwise it ends with the tab. */
function storeSession(session: Session, remember: boolean) {
  clearStoredSession();
  (remember ? localStorage : sessionStorage).setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export async function login(credentials: LoginCredentials): Promise<Session> {
  if (import.meta.env.PROD) {
    throw new Error("Sign-in is not available yet because the authentication service is not connected.");
  }

  await wait(600);

  const account = demoAccounts.find(
    (item) => item.staffId.toLowerCase() === credentials.staffId.trim().toLowerCase()
  );

  if (!account || credentials.password.length === 0) {
    throw new Error("Incorrect staff ID or password.");
  }

  const lifetime = credentials.rememberMe
    ? REMEMBER_DAYS * 24 * 3_600_000
    : SESSION_HOURS * 3_600_000;

  const session: Session = { user: account, expiresAt: Date.now() + lifetime };
  storeSession(session, credentials.rememberMe);
  return session;
}

export async function logout(): Promise<void> {
  // Real version: tell the server to end the session, then clear local state.
  clearStoredSession();
}

export function restoreSession(): RestoreResult {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY) ?? sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return { status: "none" };

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!isValidSession(parsed)) {
      clearStoredSession();
      return { status: "none" };
    }

    if (parsed.expiresAt <= Date.now()) {
      clearStoredSession();
      return { status: "expired" };
    }

    return { status: "active", session: parsed };
  } catch {
    clearStoredSession();
    return { status: "none" };
  }
}
