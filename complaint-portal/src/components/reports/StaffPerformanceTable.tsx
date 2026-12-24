import { getInitials } from "../../utils/complaintHelpers";
import { formatDuration, type StaffPerformance } from "../../utils/reportStats";

function StaffPerformanceTable({ rows }: { rows: StaffPerformance[] }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
      <div className="px-5 py-4">
        <h2 className="text-base font-semibold text-[#102F46]">Staff performance</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-y border-[#E4EBF0] bg-[#F7F9FB] text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]">
              <th scope="col" className="px-5 py-3">Staff member</th>
              <th scope="col" className="px-5 py-3">Assigned</th>
              <th scope="col" className="px-5 py-3">Active</th>
              <th scope="col" className="px-5 py-3">Resolved</th>
              <th scope="col" className="px-5 py-3">Escalated</th>
              <th scope="col" className="px-5 py-3">Avg. resolution time</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EEF2F5]">
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[#6F7F8A]">
                  No assigned complaints in this period.
                </td>
              </tr>
            )}

            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-[#F9FBFC]">
                <td className="px-5 py-4">
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DDF3F7] text-xs font-bold text-[#066780]" aria-hidden="true">
                      {getInitials(row.name)}
                    </span>
                    <span>
                      <span className="block font-semibold text-[#102F46]">{row.name}</span>
                      <span className="block text-xs text-[#6F7F8A]">{row.department}</span>
                    </span>
                  </span>
                </td>
                <td className="px-5 py-4 text-[#263F51]">{row.assigned}</td>
                <td className="px-5 py-4 text-[#263F51]">{row.active}</td>
                <td className="px-5 py-4 font-semibold text-[#17724A]">{row.resolved}</td>
                <td className={`px-5 py-4 ${row.escalated > 0 ? "font-semibold text-[#9B2C20]" : "text-[#6F7F8A]"}`}>
                  {row.escalated}
                </td>
                <td className="whitespace-nowrap px-5 py-4 text-[#4F6270]">
                  {row.avgResolutionMs === null ? "–" : formatDuration(row.avgResolutionMs)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default StaffPerformanceTable;
