import type { IconType } from "react-icons";

export type StatAccent = "navy" | "green" | "amber" | "turquoise";

export interface StatCardData {
  id: string;
  label: string;
  value: string | number;
  change: number;
  changeLabel: string;
  positiveIsGood: boolean;
  icon: IconType;
  accent: StatAccent;
}

export type ComplaintStatus = "Pending" | "In Progress" | "Resolved" | "Escalated";

export interface RecentComplaint {
  id: string;
  reference: string;
  description: string;
  status: ComplaintStatus;
  receivedAt: string;
}

export type RangeKey = "7d" | "30d" | "90d";

export interface ComplaintsPoint {
  label: string;
  received: number;
  resolved: number;
}

export type ActivityType = "resolved" | "assigned" | "report" | "escalated";

export interface ActivityItem {
  id: string;
  type: ActivityType;
  message: string;
  time: string;
}

export interface QuickActionData {
  id: string;
  label: string;
  description: string;
  to: string;
  icon: IconType;
}

export interface DashboardUser {
  name: string;
  role: string;
  unreadNotifications: number;
}

export interface DepartmentShare {
  name: string;
  value: number;
  color: string;
}
