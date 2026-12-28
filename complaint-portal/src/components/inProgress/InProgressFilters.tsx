/* eslint-disable react-refresh/only-export-components */
import type { ComplaintCategory, ComplaintPriority } from "../../types/complaints";

export type Scope = "mine" | "all";
export type PriorityFilter = "All" | ComplaintPriority;
export type CategoryFilter = "All" | ComplaintCategory;
export type InProgressSort = "longest" | "priority" | "recent";

export const priorityFilters: PriorityFilter[] = ["All", "Critical", "High", "Medium", "Low"];

const categoryOptions: ComplaintCategory[] = [
  "Water Supply",
  "Leakage",
  "Billing",
  "Meter Issues",
  "Other",
];

const sortOptions: { key: InProgressSort; label: string }[] = [
  { key: "longest", label: "Longest in progress" },
  { key: "priority", label: "Highest priority" },
  { key: "recent", label: "Most recently started" },
];

interface InProgressFiltersProps {
  scope: Scope;
  onScopeChange: (scope: Scope) => void;
  canFilterMine: boolean;
  priority: PriorityFilter;
  onPriorityChange: (priority: PriorityFilter) => void;
  counts: Record<PriorityFilter, number>;
  category: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  sort: InProgressSort;
  onSortChange: (sort: InProgressSort) => void;
}

const selectClass =
  "h-10 rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm font-medium text-[#263F51] outline-none transition focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15";

function InProgressFilters({
  scope,
  onScopeChange,
  canFilterMine,
  priority,
  onPriorityChange,
  counts,
  category,
  onCategoryChange,
  sort,
  onSortChange,
}: InProgressFiltersProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Whose work to show"
          className="inline-flex self-start rounded-lg bg-[#F1F5F8] p-1"
        >
          {([
            { value: "mine", label: "My work" },
            { value: "all", label: "Everyone" },
          ] as { value: Scope; label: string }[]).map(({ value, label }) => {
            const selected = scope === value;
            const disabled = value === "mine" && !canFilterMine;

            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                title={disabled ? "You have no complaints assigned to your own account." : undefined}
                onClick={() => onScopeChange(value)}
                className={`rounded-md px-4 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4] disabled:cursor-not-allowed disabled:opacity-50 ${
                  selected ? "bg-white text-[#082B46] shadow-sm" : "text-[#5F6F7B] hover:text-[#082B46]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="in-progress-category" className="sr-only">
              Category
            </label>
            <select
              id="in-progress-category"
              value={category}
              onChange={(event) => onCategoryChange(event.target.value as CategoryFilter)}
              className={selectClass}
            >
              <option value="All">All categories</option>
              {categoryOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="in-progress-sort" className="text-sm text-[#5F6F7B]">
              Sort by
            </label>
            <select
              id="in-progress-sort"
              value={sort}
              onChange={(event) => onSortChange(event.target.value as InProgressSort)}
              className={selectClass}
            >
              {sortOptions.map(({ key, label }) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div role="group" aria-label="Filter by priority" className="flex flex-wrap gap-2">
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
              <span className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-white/25 text-white" : "bg-white text-[#5F6F7B]"}`}>
                {counts[filter]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default InProgressFilters;
