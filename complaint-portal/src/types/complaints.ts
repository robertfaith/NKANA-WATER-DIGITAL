import type { UserRole } from "../config/sidebarConfig";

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
  branch?: string;
  /** Decides what they can open. The job title above is only a name. */
  loginRole?: UserRole;
  /** False until they have a login. */
  canSignIn?: boolean;
  staffId?: string;
}

/** A finer label inside a category, used by the billing work queues. */
export type ComplaintTopic = "Payment dispute" | "Meter reading" | "Account query";

export interface Customer {
  accountNumber: string;
  name: string;
  phone: string;
  address: string;
}

/** Filled in when an officer submits work, cleared when a supervisor approves or returns it. */
export interface ResolutionSubmission {
  note: string;
  /** ISO date-time. */
  at: string;
  by: string;
  byId: string;
}

export interface ComplaintPhoto {
  id: string;
  stage: "REPORT" | "BEFORE" | "AFTER";
}

/** Another customer's report of the same problem. */
export interface JoinedReport {
  id: string;
  reference: string;
  receivedAt: string;
  customerName?: string;
  contactNumber?: string;
  photos: ComplaintPhoto[];
}

/** Reasons accepted for a late complaint. "Too busy" is deliberately not one of them. */
export type DelayCategory =
  | "Waiting for spare parts or materials"
  | "Major repair or excavation needed"
  | "Site could not be accessed"
  | "Customer could not be reached"
  | "Waiting for another department"
  | "Vehicle or equipment not available"
  | "Bad weather"
  | "Power outage"
  | "Other";

export interface DelayReason {
  id: string;
  category: DelayCategory;
  explanation: string;
  /** New date it will be finished by, as YYYY-MM-DD. */
  newDate: string;
  /** ISO date-time. */
  at: string;
  by: string;
  byStaffId: string;
  /** Missing until a supervisor decides whether the reason is valid. */
  review?: { accepted: boolean; comment?: string; by: string; at: string };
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
  topic?: ComplaintTopic;
  /** Account number of the customer who reported it. */
  customerAccount?: string;
  /** Waiting for a supervisor to approve. */
  submission?: ResolutionSubmission;
  /** Why it is late. Oldest first; the last one counts. */
  delays?: DelayReason[];
  kind: "COMPLAINT" | "LEAK" | "SEWER";
  /** Short title, or the type of leak or sewer problem. */
  subject: string;
  branch: string;
  contactNumber?: string;
  /** Street or landmark, in the customer's words. */
  landmark?: string;
  gps?: { latitude: number; longitude: number; accuracyMetres: number };
  overflowing?: boolean;
  materials?: string;
  resolvedAt?: string;
  /** When the customer last said it was not fixed. */
  reopenedAt?: string;
  reopenedCount: number;
  /** When the customer confirmed it is fixed. */
  confirmedAt?: string;
  photos: ComplaintPhoto[];
  duplicates: JoinedReport[];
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
