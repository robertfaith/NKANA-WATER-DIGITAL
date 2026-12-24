import { USE_MOCK_DATA } from "../constants/config";
import { mockDashboardData } from "../data/mockDashboardData";
import { DashboardData, Transaction } from "../types/dashboard.types";
import { api } from "./api";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getDashboard(): Promise<DashboardData> {
  if (USE_MOCK_DATA) {
    await delay(400);
    return mockDashboardData;
  }
  return api.get<DashboardData>("/api/account/dashboard");
}

export async function getTransactions(): Promise<Transaction[]> {
  if (USE_MOCK_DATA) {
    await delay(300);
    return mockDashboardData.transactions;
  }
  return api.get<Transaction[]>("/api/account/transactions");
}
