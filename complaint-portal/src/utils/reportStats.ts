import { staff, staffById } from "../data/complaintsData";
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  DateRange,
} from "../types/complaints";

const DAY = 86_400_000;
const HOUR = 3_600_000;

export const rangeConfig: Record<DateRange, { days: number; label: string; bucketDays: number }> = {
  "7d": { days: 7, label: "Last 7 Days", bucketDays: 1 },
  "30d": { days: 30, label: "Last 30 Days", bucketDays: 3 },
  "90d": { days: 90, label: "Last 90 Days", bucketDays: 10 },
};

export const categories: ComplaintCategory[] = [
  "Water Supply",
  "Leakage",
  "Billing",
  "Meter Issues",
  "Other",
];

export const priorities: ComplaintPriority[] = ["Critical", "High", "Medium", "Low"];

const time = (iso: string) => new Date(iso).getTime();

/** When the complaint was resolved, taken from its history. */
export function getResolvedAt(complaint: Complaint): number | undefined {
  const entry = complaint.history.find((item) => item.title === "Marked as resolved");
  return entry ? time(entry.at) : undefined;
}

/** Complaints received during the selected period. All figures are based on this group. */
export function receivedInRange(complaints: Complaint[], range: DateRange, now: number) {
  const cutoff = now - rangeConfig[range].days * DAY;
  return complaints.filter((complaint) => time(complaint.receivedAt) >= cutoff);
}

export function formatDuration(ms: number): string {
  const hours = Math.round(ms / HOUR);
  if (hours < 1) return "Under 1 hour";
  if (hours < 48) return `${hours} ${hours === 1 ? "hr" : "hrs"}`;
  const days = Math.round(hours / 24);
  return `${days} days`;
}

export function averageResolutionMs(complaints: Complaint[]): number | null {
  const durations = complaints
    .filter((complaint) => complaint.status === "Resolved")
    .map((complaint) => {
      const resolvedAt = getResolvedAt(complaint);
      return resolvedAt === undefined ? null : resolvedAt - time(complaint.receivedAt);
    })
    .filter((value): value is number => value !== null && value >= 0);

  return durations.length === 0
    ? null
    : durations.reduce((sum, value) => sum + value, 0) / durations.length;
}

export interface TrendPoint {
  label: string;
  received: number;
  resolved: number;
}

export function buildTrend(cohort: Complaint[], range: DateRange, now: number): TrendPoint[] {
  const { days, bucketDays } = rangeConfig[range];
  const count = Math.round(days / bucketDays);
  const start = now - days * DAY;

  return Array.from({ length: count }, (_, index) => {
    const from = start + index * bucketDays * DAY;
    const to = from + bucketDays * DAY;
    const last = index === count - 1;
    const within = (value: number) => value >= from && (last ? value <= to : value < to);

    return {
      label: new Date(from + (bucketDays === 1 ? DAY / 2 : 0)).toLocaleDateString(
        "en-GB",
        bucketDays === 1 ? { weekday: "short" } : { day: "numeric", month: "short" }
      ),
      received: cohort.filter((complaint) => within(time(complaint.receivedAt))).length,
      resolved: cohort.filter((complaint) => {
        const resolvedAt = getResolvedAt(complaint);
        return resolvedAt !== undefined && within(resolvedAt);
      }).length,
    };
  });
}

export function countByCategory(cohort: Complaint[]) {
  return categories.map((name) => ({
    name,
    value: cohort.filter((complaint) => complaint.category === name).length,
  }));
}

export function countByPriority(cohort: Complaint[]) {
  return priorities.map((name) => ({
    name,
    count: cohort.filter((complaint) => complaint.priority === name).length,
  }));
}

/** Complaints grouped by the department of whoever they are assigned to. */
export function countByDepartment(cohort: Complaint[]) {
  const groups = [...new Set(staff.map((member) => member.department)), "Unassigned"] as string[];

  return groups.map((name) => {
    const members = cohort.filter(
      (complaint) =>
        (staffById(complaint.assignedToId)?.department ?? "Unassigned") === name
    );

    return {
      name,
      active: members.filter((complaint) => complaint.status !== "Resolved").length,
      resolved: members.filter((complaint) => complaint.status === "Resolved").length,
    };
  });
}

export interface StaffPerformance {
  id: string;
  name: string;
  role: string;
  department: string;
  assigned: number;
  active: number;
  resolved: number;
  escalated: number;
  avgResolutionMs: number | null;
}

export function buildStaffPerformance(cohort: Complaint[]): StaffPerformance[] {
  return staff
    .map((member) => {
      const assigned = cohort.filter((complaint) => complaint.assignedToId === member.id);

      return {
        id: member.id,
        name: member.name,
        role: member.role,
        department: member.department,
        assigned: assigned.length,
        active: assigned.filter((complaint) => complaint.status !== "Resolved").length,
        resolved: assigned.filter((complaint) => complaint.status === "Resolved").length,
        escalated: assigned.filter((complaint) => complaint.status === "Escalated").length,
        avgResolutionMs: averageResolutionMs(assigned),
      };
    })
    .filter((row) => row.assigned > 0)
    .sort((a, b) => b.resolved - a.resolved || a.name.localeCompare(b.name));
}
