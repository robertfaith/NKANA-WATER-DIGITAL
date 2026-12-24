import type { IconType } from "react-icons";
import {
  IoBarChartOutline,
  IoCheckmarkCircleOutline,
  IoPauseCircleOutline,
  IoPeopleOutline,
} from "react-icons/io5";

interface StaffSummaryProps {
  total: number;
  active: number;
  inactive: number;
  /** Average active complaints per active staff member. */
  averageWorkload: number;
}

function StaffSummary({ total, active, inactive, averageWorkload }: StaffSummaryProps) {
  const items: { id: string; label: string; value: string; icon: IconType; style: string }[] = [
    { id: "total", label: "Total Staff", value: String(total), icon: IoPeopleOutline, style: "bg-[#E4EEFB] text-[#1F5FA8]" },
    { id: "active", label: "Active", value: String(active), icon: IoCheckmarkCircleOutline, style: "bg-[#E4F5EC] text-[#1E8E5A]" },
    { id: "inactive", label: "Inactive", value: String(inactive), icon: IoPauseCircleOutline, style: "bg-[#EEF2F5] text-[#5F6F7B]" },
    { id: "workload", label: "Avg. Active Complaints", value: averageWorkload.toFixed(1), icon: IoBarChartOutline, style: "bg-[#DDF3F7] text-[#087E9A]" },
  ];

  return (
    <section aria-label="Staff summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

export default StaffSummary;
