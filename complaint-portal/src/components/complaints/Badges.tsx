import type { ComplaintPriority, ComplaintStatus } from "../../types/complaints";

const statusStyles: Record<ComplaintStatus, string> = {
  Open: "bg-[#E4EEFB] text-[#1F5FA8]",
  "In Progress": "bg-[#DDF3F7] text-[#066780]",
  Resolved: "bg-[#E4F5EC] text-[#17724A]",
  Pending: "bg-[#FCF1DC] text-[#8A5A00]",
  Escalated: "bg-[#FDECEA] text-[#9B2C20]",
};

const priorityStyles: Record<ComplaintPriority, string> = {
  Low: "bg-[#EEF2F5] text-[#4F6270]",
  Medium: "bg-[#EFE9FB] text-[#5B3FA8]",
  High: "bg-[#FDEBDD] text-[#B4540A]",
  Critical: "bg-[#FDECEA] text-[#9B2C20]",
};

const base =
  "inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold";

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return <span className={`${base} ${statusStyles[status]}`}>{status}</span>;
}

export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  return <span className={`${base} ${priorityStyles[priority]}`}>{priority}</span>;
}
