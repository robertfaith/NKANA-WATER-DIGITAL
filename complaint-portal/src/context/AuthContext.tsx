/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AuthStatus, AuthUser } from "../types/auth";
import type { LoginCredentials } from "../types/auth";
import { sidebarConfig, type UserRole } from "../config/sidebarConfig";
import { clearAll } from "../data/sync";
import { apiRequest, setSignedOutHandler } from "../services/api";

interface AuthContextValue {
  user: AuthUser | null;
  /** "loading" while the saved session is being checked. */
  status: AuthStatus;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const applyUser = (next: AuthUser | null) => {
    clearAll();
    setUser(next);
    setStatus(next ? "authenticated" : "unauthenticated");
  };

  const normalizeUser = (apiUser: Partial<AuthUser> & { name?: string; role?: UserRole }): AuthUser => {
    // The database also has an older "ADMIN" role, which has no menu of its own
    const role: string = apiUser.userRole ?? apiUser.role ?? "CUSTOMER_SERVICE";
    return {
    ...apiUser,
    staffName: apiUser.staffName ?? apiUser.name ?? "Employee Name",
    userRole: role in sidebarConfig ? (role as UserRole) : role === "ADMIN" ? "SYSTEM_ADMIN" : "CUSTOMER_SERVICE",
    staffId: apiUser.staffId ?? "",
    // The API sends null when these are not set
    branch: apiUser.branch ?? undefined,
    email: apiUser.email ?? undefined,
    };
  };

  useEffect(() => {
    void apiRequest<{ user: Partial<AuthUser> & { name?: string; role?: UserRole } }>("/auth/me")
      .then(({ user: restoredUser }) => applyUser(normalizeUser(restoredUser)))
      // Don't sign out someone who logged in while this check was still running
      .catch(() => setStatus((current) => (current === "loading" ? "unauthenticated" : current)));
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const { user: loggedInUser } = await apiRequest<{ user: Partial<AuthUser> & { name?: string; role?: UserRole } }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: credentials.staffId, password: credentials.password }),
    });
    applyUser(normalizeUser(loggedInUser));
  };

  const logout = async () => {
    applyUser(null);
    await apiRequest<void>("/auth/logout", { method: "POST" }).catch(() => undefined);
  };

  const changePassword = async (current: string, next: string) => {
    await apiRequest<void>("/auth/password", { method: "POST", body: JSON.stringify({ current, next }) });
    setUser((person) => person && { ...person, mustChangePassword: false });
  };

  // Leave as soon as any request says the session has ended. The portal asks every 30 seconds
  // and whenever someone comes back to the tab. A dropped connection does not sign anyone out.
  const signedIn = user !== null;
  useEffect(() => {
    if (!signedIn) return;
    setSignedOutHandler(() => {
      clearAll();
      setUser(null);
      setStatus("unauthenticated");
    });
    return () => setSignedOutHandler(() => {});
  }, [signedIn]);

  return (
    <AuthContext.Provider value={{ user, status, login, logout, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
