import { USE_MOCK_DATA } from "../constants/config";
import { mockDashboardData } from "../data/mockDashboardData";
import { DashboardData, Transaction } from "../types/dashboard.types";
import { Bill, PaymentRecord } from "../types/services.types";
import { api } from "./api";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getDashboard(): Promise<DashboardData> {
  if (USE_MOCK_DATA) {
    await delay(400);
    return mockDashboardData;
  }
  return api.get<DashboardData>("/account/dashboard");
}

/** Bills and payments in one list, newest first. Built from the two endpoints in CUSTOMER_API_CONTRACT.md. */
export async function getTransactions(): Promise<Transaction[]> {
  if (USE_MOCK_DATA) {
    await delay(300);
    return mockDashboardData.transactions;
  }
  const [payments, bills] = await Promise.all([
    api.get<PaymentRecord[]>("/account/transactions"),
    api.get<Bill[]>("/account/bills"),
  ]);

  const items: Transaction[] = [
    ...payments.map((p) => ({
      id: `payment-${p.id}`,
      type: "payment" as const,
      title: p.kind === "credit" ? "Water credit purchase" : "Payment received",
      amount: p.amount,
      date: p.date,
      status: p.status,
    })),
    ...bills.map((b) => ({
      id: `bill-${b.id}`,
      type: "bill" as const,
      title: `${b.period} bill`,
      amount: b.amount,
      date: b.issuedDate,
      status: "completed" as const, // the bill was issued; what is owed shows under View Bills
    })),
  ];
  return items.sort((a, b) => b.date.localeCompare(a.date));
}
