import { IoPersonAddOutline, IoSearchOutline } from "react-icons/io5";

import { departmentOptions } from "../../data/staffOptions";
import type { Department } from "../../types/complaints";

export type DepartmentFilter = "All" | Department;
export type ActiveFilter = "All" | "Active" | "Inactive";

interface StaffToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  department: DepartmentFilter;
  onDepartmentChange: (value: DepartmentFilter) => void;
  status: ActiveFilter;
  onStatusChange: (value: ActiveFilter) => void;
  /** Left out for people who may only look. */
  onAdd?: () => void;
}

const selectClass =
  "h-10 rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm font-medium text-[#263F51] outline-none transition focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15";

function StaffToolbar({
  search,
  onSearchChange,
  department,
  onDepartmentChange,
  status,
  onStatusChange,
  onAdd,
}: StaffToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm lg:flex-row lg:items-center">
      <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#DCE5EB] bg-[#F7F9FB] px-3 transition focus-within:border-[#159BB4] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#159BB4]/15">
        <IoSearchOutline size={18} className="shrink-0 text-[#6F8190]" aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Search staff by name, job title or email"
          placeholder="Search by name, job title or email"
          className="h-full w-full min-w-0 bg-transparent text-sm text-[#18384D] outline-none placeholder:text-[#7F8E99]"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div>
          <label htmlFor="staff-department-filter" className="sr-only">
            Department
          </label>
          <select
            id="staff-department-filter"
            value={department}
            onChange={(event) => onDepartmentChange(event.target.value as DepartmentFilter)}
            className={selectClass}
          >
            <option value="All">All departments</option>
            {departmentOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="staff-status-filter" className="sr-only">
            Status
          </label>
          <select
            id="staff-status-filter"
            value={status}
            onChange={(event) => onStatusChange(event.target.value as ActiveFilter)}
            className={selectClass}
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {onAdd && (
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#087E9A] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#066780] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/30"
        >
          <IoPersonAddOutline size={18} aria-hidden="true" />
          Add Staff Member
        </button>
        )}
      </div>
    </div>
  );
}

export default StaffToolbar;
