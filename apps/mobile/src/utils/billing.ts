import { Bill, BillStatus } from "../types/services.types";

export const round2 = (n: number) => Math.round(n * 100) / 100;

export const billBalance = (b: Bill) => round2(Math.max(0, b.amount - b.paidAmount));

export const totalOutstanding = (bills: Bill[]) =>
  round2(bills.reduce((sum, b) => sum + billBalance(b), 0));

/** Status shown to the customer (adds "overdue" once the due date has passed). */
export function effectiveStatus(b: Bill, now: Date = new Date()): BillStatus {
  if (billBalance(b) <= 0) return "paid";
  const dueEnd = new Date(b.dueDate).getTime() + 24 * 60 * 60 * 1000;
  if (dueEnd < now.getTime()) return "overdue";
  return b.paidAmount > 0 ? "partial" : "unpaid";
}

/** Bills are kept newest first. */
export const latestBill = (bills: Bill[]): Bill | undefined => bills[0];
