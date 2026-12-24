export type QuickActionKey = "consumption" | "history" | "complaints" | "account";

export interface Transaction {
  id: string;
  type: "payment" | "bill";
  title: string;
  amount: number;
  date: string; // ISO date
  status: "completed" | "pending" | "failed";
}

export interface UsagePoint {
  month: string; // "Jul"
  units: number; // cubic metres
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
}

export interface DashboardData {
  user: { fullName: string; phone?: string };
  account: {
    accountNumber: string;
    customerName: string;
    meterNumber?: string;
    address?: string;
    status: "active" | "suspended";
  };
  balance: { amount: number; currency: string; dueDate?: string };
  usage: UsagePoint[];
  transactions: Transaction[];
  announcements: Announcement[];
}
