import type { IconType } from "react-icons";
import { IoAlertCircleOutline, IoTimeOutline, IoWarningOutline } from "react-icons/io5";

import { OVERDUE_HOURS } from "../../utils/escalation";

interface EscalatedSummaryProps {
  total: number;
  critical: number;
  overdue: number;
}

interface Item {
  id: string;
  label: string;
  value: number;
  icon: IconType;
  iconStyle: string;
}

function EscalatedSummary({ total, critical, overdue }: EscalatedSummaryProps) {
  const items: Item[] = [
    {
      id: "total",
      label: "Escalated Complaints",
      value: total,
      icon: IoWarningOutline,
      iconStyle: "bg-[#FDECEA] text-[#C0392B]",
    },
    {
      id: "critical",
      label: "Critical Priority",
      value: critical,
      icon: IoAlertCircleOutline,
      iconStyle: "bg-[#FDEBDD] text-[#C8650F]",
    },
    {
      id: "overdue",
      label: `Waiting over ${OVERDUE_HOURS} hours`,
      value: overdue,
      icon: IoTimeOutline,
      iconStyle: "bg-[#EFE9FB] text-[#6B4BC2]",
    },
  ];

  return (
    <section aria-label="Escalation summary" className="grid gap-4 sm:grid-cols-3">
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

export default EscalatedSummary;
