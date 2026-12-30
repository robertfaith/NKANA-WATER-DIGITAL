import type { DateRange, Staff, StatusFilter } from "../types/complaints";

export const statusFilters: StatusFilter[] = [
  "All",
  "Open",
  "In Progress",
  "Resolved",
  "Escalated",
];

export const dateRanges: { key: DateRange; label: string; days: number }[] = [
  { key: "7d", label: "Last 7 Days", days: 7 },
  { key: "30d", label: "Last 30 Days", days: 30 },
  { key: "90d", label: "Last 90 Days", days: 90 },
];

/** Filled in when the portal loads, and kept up to date by staffStore. */
export const staff: Staff[] = [];

export const staffById = (id: string | null) =>
  id ? staff.find((member) => member.id === id) : undefined;
