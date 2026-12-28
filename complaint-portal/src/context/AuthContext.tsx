/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AuthUser } from "../types/auth";
import type { LoginCredentials } from "../types/auth";
import type { UserRole } from "../config/sidebarConfig";
import { apiRequest } from "../services/api";

interface AuthContextValue {
  user: AuthUser | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const normalizeUser = (apiUser: Partial<AuthUser> & { name?: string; role?: UserRole }): AuthUser => ({
    ...apiUser,
    staffName: apiUser.staffName ?? apiUser.name ?? "Employee Name",
    userRole: apiUser.userRole ?? apiUser.role ?? "CUSTOMER_SERVICE",
    staffId: apiUser.staffId ?? "",
  });

  useEffect(() => {
    void apiRequest<{ user: Partial<AuthUser> & { name?: string; role?: UserRole } }>("/auth/me")
      .then(({ user: restoredUser }) => setUser(normalizeUser(restoredUser)))
      .catch(() => setUser(null));
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const { user: loggedInUser } = await apiRequest<{ user: Partial<AuthUser> & { name?: string; role?: UserRole } }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: credentials.staffId, password: credentials.password }),
    });
    setUser(normalizeUser(loggedInUser));
  };

  const logout = async () => {
    await apiRequest<void>("/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
