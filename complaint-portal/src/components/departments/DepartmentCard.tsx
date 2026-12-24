import type { DepartmentInfo } from "../../data/departmentsData";
import type { DepartmentStats } from "../../utils/departmentStats";

interface DepartmentCardProps {
  info: DepartmentInfo;
  stats: DepartmentStats;
  selected: boolean;
  onSelect: () => void;
}

function DepartmentCard({ info, stats, selected, onSelect }: DepartmentCardProps) {
  const Icon = info.icon;

  const metrics = [
    { label: "Active", value: stats.active, style: "text-[#102F46]" },
    { label: "Escalated", value: stats.escalated, style: "text-[#9B2C20]" },
    { label: "Resolved", value: stats.resolved, style: "text-[#17724A]" },
  ];

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex flex-col rounded-2xl border bg-white p-5 text-left shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 ${
        selected
          ? "border-[#159BB4] ring-2 ring-[#159BB4]/30"
          : "border-[#E4EBF0] hover:border-[#159BB4]/60 hover:shadow-md"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DDF3F7] text-[#087E9A]">
          <Icon size={22} aria-hidden="true" />
        </span>

        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#102F46]">{info.name}</h3>
          <p className="mt-0.5 text-xs leading-5 text-[#6F7F8A]">{info.description}</p>
        </div>
      </div>

      <p className="mt-4 text-xs text-[#6F7F8A]">
        {stats.staff.length} {stats.staff.length === 1 ? "staff member" : "staff members"}
      </p>

      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[#EEF2F5] pt-4">
        {metrics.map(({ label, value, style }) => (
          <div key={label}>
            <dd className={`text-2xl font-bold tracking-tight ${style}`}>{value}</dd>
            <dt className="text-xs text-[#6F7F8A]">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-[#4F6270]">Resolution rate</span>
          <span className="font-semibold text-[#102F46]">{stats.resolutionRate}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={`${info.name} resolution rate`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={stats.resolutionRate}
          className="h-1.5 overflow-hidden rounded-full bg-[#EEF2F5]"
        >
          <div
            className="h-full rounded-full bg-[#1E8E5A]"
            style={{ width: `${stats.resolutionRate}%` }}
          />
        </div>
      </div>
    </button>
  );
}

export default DepartmentCard;
