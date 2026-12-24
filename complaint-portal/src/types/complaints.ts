import type { IconType } from "react-icons";

export type ComplaintStatus =
  | "Open"
  | "In Progress"
  | "Resolved"
  | "Pending"
  | "Escalated";

export type ComplaintPriority = "Low" | "Medium" | "High" | "Critical";

export type ComplaintCategory =
  | "Water Supply"
  | "Leakage"
  | "Billing"
  | "Meter Issues"
  | "Other";

export type Department =
  | "Customer Care"
  | "Technical Operations"
  | "Billing"
  | "Other Departments";

export type StatusFilter = "All" | "Open" | "In Progress" | "Resolved" | "Escalated";

export type DateRange = "7d" | "30d" | "90d";

export interface Staff {
  id: string;
  name: string;
  role: string;
  department: Department;
  email?: string;
  /** Treated as active unless explicitly false. */
  active?: boolean;
}

/** One event in a complaint's progress history. */
export interface ProgressEntry {
  id: string;
  /** ISO date-time. */
  at: string;
  title: string;
  note?: string;
  actor: string;
}

export interface Complaint {
  id: string;
  reference: string;
  description: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  /** ISO date string. */
  receivedAt: string;
  /** Id of the staff member working on it, or null when unassigned. */
  assignedToId: string | null;
  /** Oldest first. */
  history: ProgressEntry[];
}

export type ComplaintAccent = "blue" | "green" | "orange" | "purple";

export interface ComplaintStatData {
  id: string;
  label: string;
  value: string;
  change: number;
  changeLabel: string;
  /** True when an increase is good news. */
  positiveIsGood: boolean;
  icon: IconType;
  accent: ComplaintAccent;
  trend: number[];
}

export interface CategoryShare {
  name: ComplaintCategory;
  value: number;
  color: string;
}
