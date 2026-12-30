import { useSyncExternalStore } from "react";
import { USE_MOCK_DATA } from "../constants/config";
import { mockCustomer } from "../data/mockCustomer";
import { ApiError, api, clearToken, getToken, onUnauthorized, saveToken } from "./api";
import { smallStorage } from "./smallStorage";

export interface SessionUser {
  userId: string;
  phone: string;
  accountNumber: string;
  customerName: string;
  role: "owner" | "tenant";
}

export type SessionStatus = "restoring" | "authenticated" | "unauthenticated" | "unreachable";

interface SessionState {
  status: SessionStatus;
  user: SessionUser | null;
  message: string | null;
}

let state: SessionState = { status: "restoring", user: null, message: null };
const CACHE_KEY = "nkana_last_user";
let started = false;
let validating: Promise<void> | null = null;

const listeners = new Set<() => void>();
const endHandlers = new Set<() => void>();
const set = (next: SessionState) => {
  state = next;
  listeners.forEach((l) => l());
};

/** Lets other stores wipe their cached customer data when the session ends. */
export function onSessionEnd(handler: () => void): () => void {
  endHandlers.add(handler);
  return () => {
    endHandlers.delete(handler);
  };
}

async function endSession(message: string | null) {
  await clearToken();
  await smallStorage.remove(CACHE_KEY);
  endHandlers.forEach((h) => h());
  set({ status: "unauthenticated", user: null, message });
}

/** Asks the API whether the stored token is still valid for an active account member. */
async function validate(): Promise<void> {
  let token: string | null;
  try {
    token = await getToken();
  } catch (e) {
    set({
      status: "unreachable",
      user: null,
      message: e instanceof Error ? e.message : "Could not access this device's secure session.",
    });
    return;
  }
  if (!token) {
    set({ status: "unauthenticated", user: null, message: null });
    return;
  }
  // Development-only opt-in: sample data and no server. The login screen still comes first.
  if (USE_MOCK_DATA) {
    set({
      status: "authenticated",
      user: {
        userId: "mock",
        phone: mockCustomer.phone,
        accountNumber: mockCustomer.accountNumber,
        customerName: mockCustomer.fullName,
        role: mockCustomer.role,
      },
      message: null,
    });
    return;
  }
  try {
    const me = await api.get<SessionUser>("/auth/me");
    await smallStorage.write(CACHE_KEY, me);
    set({ status: "authenticated", user: me, message: null });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      await endSession("Your session has expired. Please sign in again.");
    } else if (e instanceof ApiError && e.status === 403) {
      await endSession("Your access to this account is not active.");
    } else {
      // No network: someone already signed in can still open the app and write a report.
      // The server checks the session again before it accepts anything.
      const last = await smallStorage.read<SessionUser>(CACHE_KEY);
      if (last && e instanceof ApiError && e.status === 0) {
        set({ status: "authenticated", user: last, message: null });
        return;
      }
      set({
        status: "unreachable",
        user: null,
        message: e instanceof Error ? e.message : "Could not check your session.",
      });
    }
  }
}

export const sessionStore = {
  getState: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Checks the stored session once per app launch. Safe to call from many screens. */
  ensureRestored() {
    if (started) return;
    started = true;
    validating = validate().finally(() => {
      validating = null;
    });
  },

  /** Try again after "unreachable". */
  async retry() {
    if (validating) return validating;
    set({ ...state, status: "restoring" });
    validating = validate().finally(() => {
      validating = null;
    });
    return validating;
  },

  /** Stores a freshly issued token, but only keeps it if /auth/me accepts it. */
  async signIn(token: string) {
    await saveToken(token);
    await (validating ?? validate());
    if (state.status !== "authenticated") {
      const message = state.message ?? "Could not start your session.";
      await clearToken();
      throw new Error(message);
    }
  },

  async signOut() {
    // Tell the server first, but never keep someone signed in because the network is down
    if (!USE_MOCK_DATA) await api.post("/auth/logout").catch(() => undefined);
    await endSession(null);
  },
};

// Any authenticated request answered with 401 ends the session.
onUnauthorized(() => {
  if (state.status === "authenticated") void endSession("Your session has expired. Please sign in again.");
});

export function useSession(): SessionState {
  return useSyncExternalStore(sessionStore.subscribe, sessionStore.getState, sessionStore.getState);
}
