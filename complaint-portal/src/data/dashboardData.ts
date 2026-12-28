import {
  IoAddCircleOutline,
  IoClipboardOutline,
  IoPeopleOutline,
  IoStatsChartOutline,
} from "react-icons/io5";
import type { DashboardUser, QuickActionData } from "../types/dashboard";

export const quickActions: QuickActionData[] = [
  { id: "new-complaint", label: "New Complaint", description: "Register a customer complaint", to: "/complaints", icon: IoAddCircleOutline },
  { id: "complaints", label: "All Complaints", description: "Review complaint records", to: "/complaints", icon: IoClipboardOutline },
  { id: "staff", label: "Staff", description: "Manage assigned staff", to: "/staff", icon: IoPeopleOutline },
  { id: "reports", label: "Reports", description: "View operational reports", to: "/reports", icon: IoStatsChartOutline },
];

export const currentUser: DashboardUser = {
  name: "Employee Name",
  role: "Complaints Officer",
  unreadNotifications: 3,
};
