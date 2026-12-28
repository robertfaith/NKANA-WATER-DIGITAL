import type { IconType } from "react-icons";
import {
  IoAlertCircleOutline,
  IoConstructOutline,
  IoHourglassOutline,
  IoTimerOutline,
} from "react-icons/io5";

import { STALLED_DAYS } from "../../utils/inProgress";

interface InProgressSummaryProps {
  total: number;
  urgent: number;
  stalled: number;
  /** Average time in progress, already formatted. Null when there is nothing in progress. */
  averageElapsed: string | null;
}

function InProgressSummary({ total, urgent, stalled, averageElapsed }: InProgressSummaryProps) {
  const items: { id: string; label: string; value: string; icon: IconType; style: string }[] = [
    { id: "total", label: "In Progress", value: String(total), icon: IoConstructOutline, style: "bg-[#DDF3F7] text-[#087E9A]" },
    { id: "urgent", label: "Critical or High Priority", value: String(urgent), icon: IoAlertCircleOutline, style: "bg-[#FDEBDD] text-[#C8650F]" },
    { id: "average", label: "Avg. Time in Progress", value: averageElapsed ?? "–", icon: IoTimerOutline, style: "bg-[#E4EEFB] text-[#1F5FA8]" },
    { id: "stalled", label: `Over ${STALLED_DAYS} Days`, value: String(stalled), icon: IoHourglassOutline, style: "bg-[#EFE9FB] text-[#6B4BC2]" },
  ];

  return (
    <section aria-label="In progress summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ id, label, value, icon: Icon, style }) => (
        <div
          key={id}
          className="flex items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm"
        >
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${style}`}>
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

export default InProgressSummary;
