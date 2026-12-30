/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { api, setSignedOutHandler } from "./api";

export interface User {
  id: string;
  name: string;
  role: string;
  branch: string | null;
  mustChangePassword: boolean;
}

interface Auth {
  /** undefined while the saved sign-in is being checked */
  user: User | null | undefined;
  signIn: (staffId: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    api<{ user: User }>("/auth/me").then(
      (answer) => setUser(answer.user),
      // Someone may have signed in while this was still being checked
      () => setUser((current) => current ?? null)
    );
    setSignedOutHandler(() => setUser(null));
    return () => setSignedOutHandler(() => {});
  }, []);

  const value: Auth = {
    user,
    signIn: async (staffId, password) => setUser((await api<{ user: User }>("/auth/login", { email: staffId, password })).user),
    signOut: async () => {
      await api("/auth/logout", {}).catch(() => undefined);
      setUser(null);
    },
    changePassword: async (current, next) => {
      await api("/auth/password", { current, next });
      setUser((person) => person && { ...person, mustChangePassword: false });
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used within AuthProvider");
  return auth;
}

/** The server checks all of these again. Here they only decide what is shown. */
export const canOpen = (role: string) => ["SYSTEM_ADMIN", "ADMIN", "CUSTOMER_SERVICE", "DEPARTMENT_SUPERVISOR", "BRANCH_MANAGER", "MANAGEMENT"].includes(role);
export const canHandle = (role: string) => canOpen(role) && role !== "MANAGEMENT";
export const canDecide = (role: string) => ["SYSTEM_ADMIN", "ADMIN", "DEPARTMENT_SUPERVISOR", "BRANCH_MANAGER"].includes(role);
