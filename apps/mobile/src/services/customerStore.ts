import { useSyncExternalStore } from "react";
import { mockBills } from "../data/mockBills";
import { mockCustomer } from "../data/mockCustomer";
import { mockPayments } from "../data/mockPayments";
import { AccountType, Bill, Customer, PaymentRecord } from "../types/services.types";
import { round2 } from "../utils/billing";

interface State {
  customer: Customer;
  bills: Bill[];
  payments: PaymentRecord[];
}

let state: State = {
  customer: { ...mockCustomer },
  bills: mockBills,
  payments: mockPayments,
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Pays the oldest bills first. */
function applyToBills(bills: Bill[], amount: number): Bill[] {
  let remaining = amount;
  const updated = new Map<string, Bill>();
  const oldestFirst = [...bills].sort((a, b) => a.issuedDate.localeCompare(b.issuedDate));
  for (const bill of oldestFirst) {
    const owed = round2(bill.amount - bill.paidAmount);
    if (owed <= 0 || remaining <= 0) continue;
    const pay = Math.min(owed, remaining);
    remaining = round2(remaining - pay);
    const paidAmount = round2(bill.paidAmount + pay);
    updated.set(bill.id, { ...bill, paidAmount, status: paidAmount >= bill.amount ? "paid" : "partial" });
  }
  return bills.map((b) => updated.get(b.id) ?? b);
}

/**
 * In-memory prototype store. When the Express/PostgreSQL API exists, replace
 * these methods with API calls and keep the same hook for the screens.
 */
export const customerStore = {
  getState: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Demonstration helper: lets the presenter show both account types. */
  setAccountType(accountType: AccountType) {
    state = { ...state, customer: { ...state.customer, accountType } };
    emit();
  },

  updateContact(patch: Partial<Pick<Customer, "phone" | "email" | "address">>) {
    state = { ...state, customer: { ...state.customer, ...patch } };
    emit();
  },

  recordPayment(record: PaymentRecord) {
    const customer =
      record.kind === "credit"
        ? { ...state.customer, waterCreditM3: round2(state.customer.waterCreditM3 + (record.creditM3 ?? 0)) }
        : state.customer;
    const bills = record.kind === "bill" ? applyToBills(state.bills, record.amount) : state.bills;
    state = { customer, bills, payments: [record, ...state.payments] };
    emit();
  },
};

export function useCustomerStore(): State {
  return useSyncExternalStore(customerStore.subscribe, customerStore.getState, customerStore.getState);
}
