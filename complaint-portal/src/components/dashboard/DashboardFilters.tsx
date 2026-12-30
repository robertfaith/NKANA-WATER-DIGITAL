/* eslint-disable react-refresh/only-export-components */
// Everything for the dashboard filters in one file: the filter types, the filtering and
// dashboard calculations, and the filter panel itself.
// The only data it needs from outside is passed in (the branch list and two lookup functions),
// so none of the mock data is in here.
import { useId, useState } from "react";
import type { IconType } from "react-icons";
import {
  IoAlertCircleOutline,
  IoCheckmarkCircleOutline,
  IoChevronDownOutline,
  IoCloseOutline,
  IoFunnelOutline,
  IoPersonOutline,
  IoPersonRemoveOutline,
  IoRefreshOutline,
  IoTimeOutline,
  IoWarningOutline,
  IoWaterOutline,
} from "react-icons/io5";

import type {
  Complaint,
  ComplaintPriority,
  ComplaintStatus,
  Department,
} from "../../types/complaints";
import type {
  ActivityItem,
  ActivityType,
  ComplaintsPoint,
  DepartmentShare,
  RangeKey,
  RecentComplaint,
  StatCardData,
} from "../../types/dashboard";

/* -------------------------------------------------------------------------- */
/* Types and defaults                                                         */
/* -------------------------------------------------------------------------- */

/** "Active" means any complaint that is not resolved yet. */
export type StatusFilterValue = "All" | "Active" | ComplaintStatus;
export type AssigneeFilter = "everyone" | "me" | "unassigned";

export interface DashboardFilterState {
  branch: string;
  priority: "All" | ComplaintPriority;
  department: "All" | Department;
  status: StatusFilterValue;
  assignee: AssigneeFilter;
}

export const defaultDashboardFilters: DashboardFilterState = {
  branch: "All",
  priority: "All",
  department: "All",
  status: "All",
  assignee: "everyone",
};

/** Tell the filters where a complaint's branch and department come from. */
export interface ComplaintLookups {
  getBranch: (complaint: Complaint) => string;
  /** Department of the person it is assigned to, or undefined when unassigned. */
  getDepartment: (complaint: Complaint) => Department | undefined;
}

/* -------------------------------------------------------------------------- */
/* Filtering and dashboard calculations                                       */
/* -------------------------------------------------------------------------- */

const DAY = 86_400_000;
const time = (iso: string) => new Date(iso).getTime();

export function applyDashboardFilters(
  complaints: Complaint[],
  filters: DashboardFilterState,
  lookups: ComplaintLookups,
  myStaffRecordId?: string
): Complaint[] {
  return complaints.filter((complaint) => {
    if (filters.branch !== "All" && lookups.getBranch(complaint) !== filters.branch) return false;
    if (filters.priority !== "All" && complaint.priority !== filters.priority) return false;
    if (filters.department !== "All" && lookups.getDepartment(complaint) !== filters.department) {
      return false;
    }

    if (filters.status === "Active") {
      if (complaint.status === "Resolved") return false;
    } else if (filters.status !== "All" && complaint.status !== filters.status) {
      return false;
    }

    if (filters.assignee === "me") {
      if (!myStaffRecordId || complaint.assignedToId !== myStaffRecordId) return false;
    }
    if (filters.assignee === "unassigned" && complaint.assignedToId !== null) return false;

    return true;
  });
}

function getResolvedAt(complaint: Complaint): number | undefined {
  const entry = complaint.history.find((item) => item.title === "Marked as resolved");
  return entry ? time(entry.at) : undefined;
}

function relativeTime(iso: string, now: number): string {
  const minutes = Math.floor((now - time(iso)) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;

  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Complaints received in the last 30 days compared with the 30 days before, as a percentage. */
function changeVsPreviousPeriod(list: Complaint[], now: number): number {
  const period = 30 * DAY;
  const current = list.filter((c) => time(c.receivedAt) >= now - period).length;
  const previous = list.filter(
    (c) => time(c.receivedAt) >= now - 2 * period && time(c.receivedAt) < now - period
  ).length;

  return previous === 0 ? 0 : Math.round(((current - previous) / previous) * 1000) / 10;
}

function buildStatCards(
  filtered: Complaint[],
  myStaffRecordId: string | undefined,
  now: number
): StatCardData[] {
  const resolved = filtered.filter((c) => c.status === "Resolved");
  const pending = filtered.filter((c) => c.status !== "Resolved");
  const mine = pending.filter((c) => myStaffRecordId && c.assignedToId === myStaffRecordId);

  const card = (
    id: string,
    label: string,
    list: Complaint[],
    positiveIsGood: boolean,
    icon: IconType,
    accent: StatCardData["accent"]
  ): StatCardData => ({
    id,
    label,
    value: list.length.toLocaleString("en-GB"),
    change: changeVsPreviousPeriod(list, now),
    changeLabel: "vs previous 30 days",
    positiveIsGood,
    icon,
    accent,
  });

  return [
    card("total", "Total Complaints", filtered, false, IoWaterOutline, "navy"),
    card("resolved", "Resolved Complaints", resolved, true, IoCheckmarkCircleOutline, "green"),
    card("pending", "Pending Complaints", pending, false, IoTimeOutline, "amber"),
    card("assigned", "Assigned to Me", mine, false, IoPersonOutline, "turquoise"),
  ];
}

function buildSeries(
  list: Complaint[],
  days: number,
  bucketDays: number,
  labelOptions: Intl.DateTimeFormatOptions,
  now: number
): ComplaintsPoint[] {
  const count = Math.round(days / bucketDays);
  const start = now - days * DAY;

  return Array.from({ length: count }, (_, index) => {
    const from = start + index * bucketDays * DAY;
    const to = from + bucketDays * DAY;
    const last = index === count - 1;
    const within = (value: number) => value >= from && (last ? value <= to : value < to);

    return {
      label: new Date(from + (bucketDays === 1 ? DAY / 2 : 0)).toLocaleDateString("en-GB", labelOptions),
      received: list.filter((c) => within(time(c.receivedAt))).length,
      resolved: list.filter((c) => {
        const resolvedAt = getResolvedAt(c);
        return resolvedAt !== undefined && within(resolvedAt);
      }).length,
    };
  });
}

const departmentColors: Record<string, string> = {
  "Customer Care": "#082B46",
  "Technical Operations": "#159BB4",
  Billing: "#8ED8E9",
  "Other Departments": "#F2A33A",
  Unassigned: "#C5D3DC",
};

function buildDepartmentShares(filtered: Complaint[], lookups: ComplaintLookups): DepartmentShare[] {
  return Object.entries(departmentColors)
    .map(([name, color]) => ({
      name,
      color,
      value: filtered.filter((c) => (lookups.getDepartment(c) ?? "Unassigned") === name).length,
    }))
    .filter((item) => item.value > 0);
}

function buildRecentComplaints(filtered: Complaint[], now: number, limit = 5): RecentComplaint[] {
  return [...filtered]
    .sort((a, b) => time(b.receivedAt) - time(a.receivedAt))
    .slice(0, limit)
    .map((c) => ({
      id: c.id,
      reference: c.reference,
      description: c.description,
      // The dashboard table has no "Open" badge, so it is shown as Pending
      status: c.status === "Open" ? "Pending" : c.status,
      receivedAt: relativeTime(c.receivedAt, now),
    }));
}

function activityType(title: string): ActivityType | null {
  if (title.startsWith("Marked as resolved")) return "resolved";
  if (title.startsWith("Assigned") || title.startsWith("Reassigned")) return "assigned";
  if (title.startsWith("Escalated")) return "escalated";
  return null;
}

function buildActivityItems(filtered: Complaint[], now: number, limit = 5): ActivityItem[] {
  const events: { at: number; item: ActivityItem }[] = [];

  for (const complaint of filtered) {
    for (const entry of complaint.history) {
      const type = activityType(entry.title);
      if (!type) continue;

      events.push({
        at: time(entry.at),
        item: {
          id: `${complaint.id}-${entry.id}`,
          type,
          message: `${complaint.reference}: ${entry.title}`,
          time: relativeTime(entry.at, now),
        },
      });
    }
  }

  return events
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
    .map(({ item }) => item);
}

/** Applies the filters and returns everything the dashboard shows, ready to pass to its components. */
export function buildDashboardView(
  allComplaints: Complaint[],
  filters: DashboardFilterState,
  lookups: ComplaintLookups,
  myStaffRecordId?: string
) {
  const now = Date.now();
  const filtered = applyDashboardFilters(allComplaints, filters, lookups, myStaffRecordId);

  const series: Record<RangeKey, ComplaintsPoint[]> = {
    "7d": buildSeries(filtered, 7, 1, { weekday: "short" }, now),
    "30d": buildSeries(filtered, 30, 3, { day: "numeric", month: "short" }, now),
    "90d": buildSeries(filtered, 90, 10, { day: "numeric", month: "short" }, now),
  };

  return {
    count: filtered.length,
    resolved: filtered.filter((complaint) => complaint.status === "Resolved").length,
    escalated: filtered.filter((complaint) => complaint.status === "Escalated").length,
    statCards: buildStatCards(filtered, myStaffRecordId, now),
    series,
    departments: buildDepartmentShares(filtered, lookups),
    recent: buildRecentComplaints(filtered, now),
    activity: buildActivityItems(filtered, now),
  };
}

/* -------------------------------------------------------------------------- */
/* Filter panel                                                               */
/* -------------------------------------------------------------------------- */

interface DashboardFiltersProps {
  filters: DashboardFilterState;
  onChange: (filters: DashboardFilterState) => void;
  branches: string[];
  /** Number of complaints before filtering, and after. */
  total: number;
  shown: number;
  /** False when the signed-in person has no complaints of their own (e.g. an administrator). */
  canFilterMine: boolean;
  /** When set, the branch is fixed to this branch (for example for a branch manager). */
  lockedBranch?: string;
}

const departmentOptions: Department[] = [
  "Customer Care",
  "Technical Operations",
  "Billing",
  "Other Departments",
];

const statusOptions: { value: StatusFilterValue; label: string }[] = [
  { value: "All", label: "All statuses" },
  { value: "Active", label: "Active (not resolved)" },
  { value: "Open", label: "Open" },
  { value: "Pending", label: "Pending" },
  { value: "In Progress", label: "In Progress" },
  { value: "Escalated", label: "Escalated" },
  { value: "Resolved", label: "Resolved" },
];

const priorityPills: { value: "All" | ComplaintPriority; dot: string; active: string }[] = [
  { value: "All", dot: "bg-[#8A9BA6]", active: "bg-[#082B46] text-white border-[#082B46]" },
  { value: "Critical", dot: "bg-[#C0392B]", active: "bg-[#C0392B] text-white border-[#C0392B]" },
  { value: "High", dot: "bg-[#E07B24]", active: "bg-[#C8650F] text-white border-[#C8650F]" },
  { value: "Medium", dot: "bg-[#8B6BD6]", active: "bg-[#6B4BC2] text-white border-[#6B4BC2]" },
  { value: "Low", dot: "bg-[#8A9BA6]", active: "bg-[#5F7482] text-white border-[#5F7482]" },
];

const assigneeOptions: { value: AssigneeFilter; label: string }[] = [
  { value: "everyone", label: "Everyone" },
  { value: "me", label: "Mine" },
  { value: "unassigned", label: "Unassigned" },
];

const presets: { label: string; icon: IconType; filters: Partial<DashboardFilterState> }[] = [
  { label: "Critical", icon: IoAlertCircleOutline, filters: { priority: "Critical" } },
  { label: "Escalated", icon: IoWarningOutline, filters: { status: "Escalated" } },
  { label: "My open work", icon: IoPersonOutline, filters: { assignee: "me", status: "Active" } },
  { label: "Needs assigning", icon: IoPersonRemoveOutline, filters: { assignee: "unassigned", status: "Active" } },
];

const selectClass =
  "h-11 w-full rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm font-medium text-[#263F51] outline-none transition focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15";

const labelClass = "mb-1.5 block text-sm font-semibold text-[#263F51]";

function DashboardFilters({
  filters,
  onChange,
  branches,
  total,
  shown,
  canFilterMine,
  lockedBranch,
}: DashboardFiltersProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  // The state "no filters", which keeps a locked branch
  const reset: DashboardFilterState = { ...defaultDashboardFilters, branch: lockedBranch ?? "All" };

  const set = <K extends keyof DashboardFilterState>(key: K, value: DashboardFilterState[K]) =>
    onChange({ ...filters, [key]: value });

  // One removable chip per filter that is switched on
  const chips: { key: keyof DashboardFilterState; label: string }[] = [];
  if (!lockedBranch && filters.branch !== "All") chips.push({ key: "branch", label: `Branch: ${filters.branch}` });
  if (filters.department !== "All") chips.push({ key: "department", label: `Department: ${filters.department}` });
  if (filters.priority !== "All") chips.push({ key: "priority", label: `Priority: ${filters.priority}` });
  if (filters.status !== "All") {
    const label = statusOptions.find((option) => option.value === filters.status)?.label;
    chips.push({ key: "status", label: `Status: ${label}` });
  }
  if (filters.assignee !== "everyone") {
    const label = assigneeOptions.find((option) => option.value === filters.assignee)?.label;
    chips.push({ key: "assignee", label: `Assigned: ${label}` });
  }

  const isPresetActive = (preset: Partial<DashboardFilterState>) => {
    const target = { ...reset, ...preset };
    return (Object.keys(target) as (keyof DashboardFilterState)[]).every(
      (key) => filters[key] === target[key]
    );
  };

  return (
    <section
      aria-label="Dashboard filters"
      className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DDF3F7] text-[#087E9A]">
          <IoFunnelOutline size={18} aria-hidden="true" />
        </span>

        <div className="mr-auto">
          <h2 className="text-base font-semibold text-[#102F46]">Filters</h2>
          <p className="text-xs text-[#6F7F8A]" aria-live="polite">
            Showing <span className="font-semibold text-[#102F46]">{shown}</span> of {total} complaints
          </p>
        </div>

        {chips.length > 0 && (
          <button
            type="button"
            onClick={() => onChange(reset)}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#087E9A] hover:bg-[#F0FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
          >
            <IoRefreshOutline size={16} aria-hidden="true" />
            Reset all
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className="inline-flex items-center gap-2 rounded-lg border border-[#C9D6DE] px-3 py-2 text-sm font-semibold text-[#263F51] hover:bg-[#F1F5F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
        >
          {open ? "Fewer filters" : "More filters"}
          {chips.length > 0 && (
            <span className="rounded-full bg-[#159BB4] px-2 py-0.5 text-xs text-white">{chips.length}</span>
          )}
          <IoChevronDownOutline
            size={16}
            className={`transition ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Quick filters */}
      <div role="group" aria-label="Quick filters" className="mt-4 flex flex-wrap gap-2">
        {presets.map(({ label, icon: Icon, filters: preset }) => {
          const active = isPresetActive(preset);
          const disabled = preset.assignee === "me" && !canFilterMine;

          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              title={disabled ? "You have no complaints assigned to your own account." : undefined}
              onClick={() =>
                onChange(active ? reset : { ...reset, ...preset })
              }
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 disabled:cursor-not-allowed disabled:opacity-50 ${
                active
                  ? "border-[#159BB4] bg-[#159BB4] text-white shadow-sm"
                  : "border-[#C9D6DE] bg-white text-[#4F6270] hover:border-[#159BB4] hover:text-[#082B46]"
              }`}
            >
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {/* The rest opens with the "More filters" button */}
      <div id={panelId} hidden={!open}>
        {/* Dropdowns */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div>
            <label htmlFor="filter-branch" className={labelClass}>Branch</label>
            <select
              id="filter-branch"
              value={lockedBranch ?? filters.branch}
              onChange={(event) => set("branch", event.target.value)}
              disabled={Boolean(lockedBranch)}
              className={`${selectClass} disabled:cursor-not-allowed disabled:bg-[#F7F9FB] disabled:text-[#5F6F7B]`}
            >
              <option value="All">All branches</option>
              {branches.map((branch) => (
                <option key={branch} value={branch}>{branch}</option>
              ))}
            </select>
            {lockedBranch && (
              <p className="mt-1.5 text-xs text-[#6F7F8A]">Fixed to your branch.</p>
            )}
          </div>

          <div>
            <label htmlFor="filter-department" className={labelClass}>Department</label>
            <select
              id="filter-department"
              value={filters.department}
              onChange={(event) => set("department", event.target.value as DashboardFilterState["department"])}
              className={selectClass}
            >
              <option value="All">All departments</option>
              {departmentOptions.map((department) => (
                <option key={department} value={department}>{department}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className={labelClass}>Status</label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(event) => set("status", event.target.value as StatusFilterValue)}
              className={selectClass}
            >
              {statusOptions.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Priority pills and assignee switch */}
        <div className="mt-5 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p id="filter-priority-label" className={labelClass}>Priority</p>
            <div role="group" aria-labelledby="filter-priority-label" className="flex flex-wrap gap-2">
              {priorityPills.map(({ value, dot, active }) => {
                const selected = filters.priority === value;

                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => set("priority", value)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 ${
                      selected ? active : "border-[#C9D6DE] bg-white text-[#4F6270] hover:bg-[#F1F5F8]"
                    }`}
                  >
                    {value !== "All" && (
                      <span className={`h-2.5 w-2.5 rounded-full ${selected ? "bg-white" : dot}`} aria-hidden="true" />
                    )}
                    {value === "All" ? "All priorities" : value}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p id="filter-assignee-label" className={labelClass}>Assigned to</p>
            <div
              role="group"
              aria-labelledby="filter-assignee-label"
              className="inline-flex rounded-lg bg-[#F1F5F8] p-1"
            >
              {assigneeOptions.map(({ value, label }) => {
                const selected = filters.assignee === value;
                const disabled = value === "me" && !canFilterMine;

                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    disabled={disabled}
                    title={disabled ? "You have no complaints assigned to your own account." : undefined}
                    onClick={() => set("assignee", value)}
                    className={`rounded-md px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4] disabled:cursor-not-allowed disabled:opacity-50 ${
                      selected ? "bg-white text-[#082B46] shadow-sm" : "text-[#5F6F7B] hover:text-[#082B46]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Active filters, removable one by one */}
      {chips.length > 0 && (
        <ul aria-label="Active filters" className="mt-5 flex flex-wrap gap-2 border-t border-[#EEF2F5] pt-4">
          {chips.map(({ key, label }) => (
            <li key={key}>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF3F7] py-1 pl-3 pr-1 text-xs font-semibold text-[#066780]">
                {label}
                <button
                  type="button"
                  onClick={() => onChange({ ...filters, [key]: reset[key] })}
                  aria-label={`Remove filter ${label}`}
                  className="rounded-full p-1 hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
                >
                  <IoCloseOutline size={14} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default DashboardFilters;
