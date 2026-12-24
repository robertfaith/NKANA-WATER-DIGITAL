import { IoPersonAddOutline } from "react-icons/io5";

import { dateRanges, statusFilters } from "../../data/complaintsData";
import type { DateRange, StatusFilter } from "../../types/complaints";

interface ComplaintFiltersProps {
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  counts: Record<StatusFilter, number>;
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  unassignedOnly: boolean;
  onUnassignedChange: (value: boolean) => void;
  unassignedCount: number;
}

function ComplaintFilters({
  status,
  onStatusChange,
  counts,
  range,
  onRangeChange,
  unassignedOnly,
  onUnassignedChange,
  unassignedCount,
}: ComplaintFiltersProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <div
        role="group"
        aria-label="Filter complaints by status"
        className="flex flex-wrap gap-2"
      >
        {statusFilters.map((filter) => {
          const active = status === filter;

          return (
            <button
              key={filter}
              type="button"
              aria-pressed={active}
              onClick={() => onStatusChange(filter)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 ${
                active
                  ? "bg-[#159BB4] text-white shadow-sm"
                  : "bg-[#F1F5F8] text-[#4F6270] hover:bg-[#E6EDF2] hover:text-[#082B46]"
              }`}
            >
              {filter === "All" ? "All Complaints" : filter}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  active ? "bg-white/25 text-white" : "bg-white text-[#5F6F7B]"
                }`}
              >
                {counts[filter]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-pressed={unassignedOnly}
          onClick={() => onUnassignedChange(!unassignedOnly)}
          className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 ${
            unassignedOnly
              ? "border-[#B4540A] bg-[#FDEBDD] text-[#8A3F05]"
              : "border-[#C9D6DE] bg-white text-[#4F6270] hover:bg-[#F1F5F8]"
          }`}
        >
          <IoPersonAddOutline size={16} aria-hidden="true" />
          Needs assigning
          <span className="rounded-full bg-white px-2 py-0.5 text-xs text-[#5F6F7B]">
            {unassignedCount}
          </span>
        </button>

        <div>
          <label htmlFor="date-range" className="sr-only">
            Date range
          </label>
          <select
            id="date-range"
            value={range}
            onChange={(event) => onRangeChange(event.target.value as DateRange)}
            className="h-10 rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm font-medium text-[#263F51] outline-none transition focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15"
          >
            {dateRanges.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default ComplaintFilters;
