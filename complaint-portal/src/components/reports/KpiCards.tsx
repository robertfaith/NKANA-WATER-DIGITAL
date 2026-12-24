import type { IconType } from "react-icons";
import {
  IoCheckmarkCircleOutline,
  IoDocumentTextOutline,
  IoTimerOutline,
  IoWarningOutline,
} from "react-icons/io5";

interface KpiCardsProps {
  received: number;
  resolved: number;
  escalated: number;
  /** Average resolution time, already formatted. Null when nothing is resolved yet. */
  averageResolution: string | null;
}

function KpiCards({ received, resolved, escalated, averageResolution }: KpiCardsProps) {
  const percent = (part: number) => (received === 0 ? 0 : Math.round((part / received) * 100));

  const items: { id: string; label: string; value: string; note: string; icon: IconType; style: string }[] = [
    {
      id: "received",
      label: "Complaints Received",
      value: String(received),
      note: "In the selected period",
      icon: IoDocumentTextOutline,
      style: "bg-[#E4EEFB] text-[#1F5FA8]",
    },
    {
      id: "resolved",
      label: "Resolved",
      value: String(resolved),
      note: `${percent(resolved)}% resolution rate`,
      icon: IoCheckmarkCircleOutline,
      style: "bg-[#E4F5EC] text-[#1E8E5A]",
    },
    {
      id: "time",
      label: "Avg. Resolution Time",
      value: averageResolution ?? "–",
      note: averageResolution ? "For resolved complaints" : "Nothing resolved yet",
      icon: IoTimerOutline,
      style: "bg-[#DDF3F7] text-[#087E9A]",
    },
    {
      id: "escalated",
      label: "Escalated",
      value: String(escalated),
      note: `${percent(escalated)}% of complaints received`,
      icon: IoWarningOutline,
      style: "bg-[#FDECEA] text-[#C0392B]",
    },
  ];

  return (
    <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ id, label, value, note, icon: Icon, style }) => (
        <div key={id} className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#5F6F7B]">{label}</p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#102F46]">{value}</p>
            </div>
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${style}`}>
              <Icon size={24} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-4 text-xs text-[#6F7F8A]">{note}</p>
        </div>
      ))}
    </section>
  );
}

export default KpiCards;
