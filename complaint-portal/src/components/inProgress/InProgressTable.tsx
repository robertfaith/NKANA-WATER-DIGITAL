import { Link } from "react-router-dom";

import { staffById } from "../../data/complaintsData";
import type { Complaint } from "../../types/complaints";
import { getInitials, getProgress } from "../../utils/complaintHelpers";
import { formatDateTime } from "../../utils/formatDateTime";
import { formatElapsed, getStartedAt, isStalled } from "../../utils/inProgress";
import { PriorityBadge } from "../complaints/Badges";

function InProgressTable({ complaints, now }: { complaints: Complaint[]; now: number }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E4EBF0] bg-[#F7F9FB] text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]">
              <th scope="col" className="px-5 py-3">Reference</th>
              <th scope="col" className="px-5 py-3">Description</th>
              <th scope="col" className="px-5 py-3">Priority</th>
              <th scope="col" className="px-5 py-3">Assigned To</th>
              <th scope="col" className="px-5 py-3">Started</th>
              <th scope="col" className="px-5 py-3">In progress for</th>
              <th scope="col" className="px-5 py-3">Progress</th>
              <th scope="col" className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EEF2F5]">
            {complaints.length === 0 && (
              <tr>
                <td colSpan={8} className="px-5 py-12 text-center text-[#6F7F8A]">
                  Nothing in progress matches these filters.
                </td>
              </tr>
            )}

            {complaints.map((complaint) => {
              const assignee = staffById(complaint.assignedToId);
              const startedAt = getStartedAt(complaint);
              const elapsed = Math.max(0, now - startedAt);
              const stalled = isStalled(elapsed);
              const progress = getProgress(complaint);

              return (
                <tr key={complaint.id} className="align-top hover:bg-[#F9FBFC]">
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#102F46]">
                    {complaint.reference}
                  </td>

                  <td className="max-w-[300px] px-5 py-4">
                    <p className="truncate text-[#263F51]" title={complaint.description}>
                      {complaint.description}
                    </p>
                    <p className="mt-1 text-xs text-[#6F7F8A]">{complaint.category}</p>
                  </td>

                  <td className="px-5 py-4">
                    <PriorityBadge priority={complaint.priority} />
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    {assignee ? (
                      <span className="flex items-center gap-2 text-[#263F51]">
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#DDF3F7] text-[10px] font-bold text-[#066780]"
                          aria-hidden="true"
                        >
                          {getInitials(assignee.name)}
                        </span>
                        {assignee.name}
                      </span>
                    ) : (
                      <span className="font-medium text-[#B4540A]">Unassigned</span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-[#6F7F8A]">
                    {formatDateTime(new Date(startedAt).toISOString())}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <span className={`font-semibold ${stalled ? "text-[#6B4BC2]" : "text-[#263F51]"}`}>
                      {formatElapsed(elapsed)}
                    </span>
                    {stalled && (
                      <span className="ml-2 rounded-full bg-[#EFE9FB] px-2 py-0.5 text-xs font-semibold text-[#5B3FA8]">
                        Long running
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div
                        role="progressbar"
                        aria-label={`Progress for ${complaint.reference}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progress}
                        className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EEF2F5]"
                      >
                        <div className="h-full rounded-full bg-[#159BB4]" style={{ width: `${progress}%` }} />
                      </div>
                      <span className="text-xs text-[#6F7F8A]">{progress}%</span>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/complaints/${complaint.id}`}
                      aria-label={`View progress for ${complaint.reference}`}
                      className="inline-block rounded-md border border-[#C9D6DE] px-3 py-1.5 text-xs font-semibold text-[#087E9A] transition hover:border-[#087E9A] hover:bg-[#F0FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="border-t border-[#E4EBF0] px-5 py-3 text-sm text-[#5F6F7B]">
        Showing {complaints.length} {complaints.length === 1 ? "complaint" : "complaints"} in progress
      </p>
    </section>
  );
}

export default InProgressTable;
