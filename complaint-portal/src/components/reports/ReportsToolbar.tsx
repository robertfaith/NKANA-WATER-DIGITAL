import { IoDownloadOutline } from "react-icons/io5";

import type { DateRange } from "../../types/complaints";
import { rangeConfig } from "../../utils/reportStats";

interface ReportsToolbarProps {
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  onExport: () => void;
  canExport: boolean;
}

function ReportsToolbar({ range, onRangeChange, onExport, canExport }: ReportsToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-[#5F6F7B]">
        Showing complaints received in the{" "}
        <span className="font-semibold text-[#102F46]">
          {rangeConfig[range].label.toLowerCase()}
        </span>
        .
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <div>
          <label htmlFor="report-range" className="sr-only">
            Date range
          </label>
          <select
            id="report-range"
            value={range}
            onChange={(event) => onRangeChange(event.target.value as DateRange)}
            className="h-10 rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm font-medium text-[#263F51] outline-none transition focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15"
          >
            {(Object.keys(rangeConfig) as DateRange[]).map((key) => (
              <option key={key} value={key}>
                {rangeConfig[key].label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onExport}
          disabled={!canExport}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#087E9A] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#066780] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <IoDownloadOutline size={18} aria-hidden="true" />
          Export CSV
        </button>
      </div>
    </div>
  );
}

export default ReportsToolbar;
