import { DashboardData } from "../types/dashboard.types";

export const mockDashboardData: DashboardData = {
  user: { fullName: "Robert Mumba", phone: "+260 97****456" },
  account: {
    accountNumber: "141001998",
    customerName: "Robert Mumba",
    meterNumber: "0123456789",
    address: "Nkana East, Kitwe",
    status: "active",
  },
  balance: { amount: 125, currency: "ZMW", dueDate: "2026-12-28" },
  usage: [
    { month: "Jul", units: 18 },
    { month: "Aug", units: 22 },
    { month: "Sep", units: 20 },
    { month: "Oct", units: 26 },
    { month: "Nov", units: 24 },
    { month: "Dec", units: 19 },
  ],
  transactions: [
    { id: "t1", type: "payment", title: "Payment received", amount: 100, date: "2026-12-10", status: "completed" },
    { id: "t2", type: "bill", title: "December bill", amount: 225, date: "2026-12-01", status: "completed" },
    { id: "t3", type: "payment", title: "Payment received", amount: 150, date: "2026-11-12", status: "completed" },
    { id: "t4", type: "payment", title: "Payment (mobile money)", amount: 80, date: "2026-11-05", status: "pending" },
    { id: "t5", type: "bill", title: "November bill", amount: 210, date: "2026-11-01", status: "completed" },
    { id: "t6", type: "payment", title: "Payment received", amount: 120, date: "2026-10-09", status: "completed" },
  ],
  announcements: [
    {
      id: "a1",
      title: "Planned maintenance",
      body: "Water supply may be interrupted in some areas on 20 Dec, 08:00 to 14:00.",
      date: "2026-12-15",
    },
  ],
};
