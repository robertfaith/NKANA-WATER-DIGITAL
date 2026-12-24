import type { IconType } from "react-icons";
import {
  IoCheckmarkCircleOutline,
  IoClipboardOutline,
  IoTimeOutline,
  IoWarningOutline,
} from "react-icons/io5";

import type { Complaint } from "../../types/complaints";

interface SummaryItem {
  id: string;
  label: string;
  value: number;
  icon: IconType;
  iconStyle: string;
}

function MyWorkSummary({ complaints }: { complaints: Complaint[] }) {
  const active = complaints.filter((c) => c.status !== "Resolved");
  const needsAttention = active.filter(
    (c) => c.status === "Escalated" || c.priority === "Critical"
  );

  const items: SummaryItem[] = [
    {
      id: "total",
      label: "Total Assigned",
      value: complaints.length,
      icon: IoClipboardOutline,
      iconStyle: "bg-[#E4EEFB] text-[#1F5FA8]",
    },
    {
      id: "active",
      label: "In My Queue",
      value: active.length,
      icon: IoTimeOutline,
      iconStyle: "bg-[#DDF3F7] text-[#087E9A]",
    },
    {
      id: "attention",
      label: "Needs Attention",
      value: needsAttention.length,
      icon: IoWarningOutline,
      iconStyle: "bg-[#FDEBDD] text-[#C8650F]",
    },
    {
      id: "resolved",
      label: "Resolved",
      value: complaints.length - active.length,
      icon: IoCheckmarkCircleOutline,
      iconStyle: "bg-[#E4F5EC] text-[#1E8E5A]",
    },
  ];

  return (
    <section
      aria-label="My workload"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {items.map(({ id, label, value, icon: Icon, iconStyle }) => (
        <div
          key={id}
          className="flex items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm"
        >
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
          >
            <Icon size={24} aria-hidden="true" />
          </span>

          <div>
            <p className="text-3xl font-bold tracking-tight text-[#102F46]">{value}</p>
            <p className="text-sm font-medium text-[#5F6F7B]">{label}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export default MyWorkSummary;
