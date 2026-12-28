/* eslint-disable react-refresh/only-export-components */
import type { ComplaintPriority } from "../../types/complaints";

export type PriorityFilter = "All" | ComplaintPriority;
export type EscalatedSort = "waiting" | "priority" | "recent";

export const priorityFilters: PriorityFilter[] = ["All", "Critical", "High", "Medium", "Low"];

const sortOptions: { key: EscalatedSort; label: string }[] = [
  { key: "waiting", label: "Longest waiting" },
  { key: "priority", label: "Highest priority" },
  { key: "recent", label: "Most recently escalated" },
];

interface EscalatedFiltersProps {
  priority: PriorityFilter;
  onPriorityChange: (priority: PriorityFilter) => void;
  counts: Record<PriorityFilter, number>;
  sort: EscalatedSort;
  onSortChange: (sort: EscalatedSort) => void;
}

function EscalatedFilters({
  priority,
  onPriorityChange,
  counts,
  sort,
  onSortChange,
}: EscalatedFiltersProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <div
        role="group"
        aria-label="Filter escalated complaints by priority"
        className="flex flex-wrap gap-2"
      >
        {priorityFilters.map((filter) => {
          const active = priority === filter;

          return (
            <button
              key={filter}
              type="button"
              aria-pressed={active}
              onClick={() => onPriorityChange(filter)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 ${
                active
                  ? "bg-[#159BB4] text-white shadow-sm"
                  : "bg-[#F1F5F8] text-[#4F6270] hover:bg-[#E6EDF2] hover:text-[#082B46]"
              }`}
            >
              {filter === "All" ? "All Priorities" : filter}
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

      <div className="flex items-center gap-2">
        <label htmlFor="escalated-sort" className="text-sm text-[#5F6F7B]">
          Sort by
        </label>
        <select
          id="escalated-sort"
          value={sort}
          onChange={(event) => onSortChange(event.target.value as EscalatedSort)}
          className="h-10 rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm font-medium text-[#263F51] outline-none transition focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15"
        >
          {sortOptions.map(({ key, label }) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default EscalatedFilters;
