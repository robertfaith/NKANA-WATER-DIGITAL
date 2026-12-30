import { useSyncExternalStore } from "react";
import { USE_MOCK_DATA } from "../constants/config";
import { mockBills } from "../data/mockBills";
import { mockCustomer } from "../data/mockCustomer";
import { mockPayments } from "../data/mockPayments";
import { Bill, Customer, PaymentRecord } from "../types/services.types";
import { ApiError, api } from "./api";
import { smallStorage } from "./smallStorage";
import { onSessionEnd } from "./session";

interface State {
  customer: Customer | null;
  bills: Bill[];
  payments: PaymentRecord[];
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
}

const initial = (): State => ({ customer: null, bills: [], payments: [], status: "idle", error: null });

let state: State = initial();
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

const CACHE_KEY = "nkana_last_profile";

async function fetchAll() {
  // Development-only opt-in. Never true in production builds (see constants/config.ts).
  if (USE_MOCK_DATA) return { customer: { ...mockCustomer }, bills: mockBills, payments: mockPayments };

  const [customer, bills, payments] = await Promise.all([
    api.get<Customer>("/account/profile"),
    api.get<Bill[]>("/account/bills"),
    api.get<PaymentRecord[]>("/account/transactions"),
  ]);
  await smallStorage.write(CACHE_KEY, customer);
  return { customer, bills, payments };
}

/** Account data for the signed-in customer, loaded from the API. */
export const customerStore = {
  getState: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  async load() {
    set({ status: "loading", error: null });
    try {
      set({ ...(await fetchAll()), status: "ready" });
    } catch (e) {
      // Without a network the profile from last time is enough to write a report
      const last = e instanceof ApiError && e.status === 0 ? await smallStorage.read<Customer>(CACHE_KEY) : null;
      if (last) {
        set({ customer: last, bills: [], payments: [], status: "ready" });
        return;
      }
      set({ status: "error", error: e instanceof Error ? e.message : "Could not load your account." });
    }
  },

  /** Quietly re-reads the server's version (for example after a payment). */
  async refresh() {
    try {
      set({ ...(await fetchAll()), status: "ready" });
    } catch {
      // keep what is on screen; the next load will retry
    }
  },

  /** Use the profile the server returned after a successful change. */
  applyProfile(customer: Customer) {
    set({ customer });
  },

  reset() {
    state = initial();
    listeners.forEach((l) => l());
  },
};

onSessionEnd(() => {
  customerStore.reset();
  void smallStorage.remove(CACHE_KEY);
});

const subscribe = customerStore.subscribe;
export const useCustomerStatus = () => useSyncExternalStore(subscribe, () => state.status, () => state.status);
export const useCustomerError = () => useSyncExternalStore(subscribe, () => state.error, () => state.error);

/** Only call inside <CustomerDataGate>, which guarantees the data is loaded. */
export function useCustomerStore(): { customer: Customer; bills: Bill[]; payments: PaymentRecord[] } {
  const s = useSyncExternalStore(subscribe, customerStore.getState, customerStore.getState);
  if (!s.customer) throw new Error("Customer data is not loaded. Render this screen inside <CustomerDataGate>.");
  return { customer: s.customer, bills: s.bills, payments: s.payments };
}
