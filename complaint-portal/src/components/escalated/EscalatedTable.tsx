import { Link } from "react-router-dom";

import { staffById } from "../../data/complaintsData";
import type { Complaint } from "../../types/complaints";
import { getInitials } from "../../utils/complaintHelpers";
import {
  formatWaiting,
  getEscalatedAt,
  getEscalationEntry,
  isOverdue,
} from "../../utils/escalation";
import { formatDateTime } from "../../utils/formatDateTime";
import { PriorityBadge } from "../complaints/Badges";

function EscalatedTable({ complaints, now }: { complaints: Complaint[]; now: number }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E4EBF0] bg-[#F7F9FB] text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]">
              <th scope="col" className="px-5 py-3">Reference</th>
              <th scope="col" className="px-5 py-3">Description</th>
              <th scope="col" className="px-5 py-3">Priority</th>
              <th scope="col" className="px-5 py-3">Assigned To</th>
              <th scope="col" className="px-5 py-3">Escalated</th>
              <th scope="col" className="px-5 py-3">Waiting</th>
              <th scope="col" className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EEF2F5]">
            {complaints.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-[#6F7F8A]">
                  No escalated complaints match this filter.
                </td>
              </tr>
            )}

            {complaints.map((complaint) => {
              const assignee = staffById(complaint.assignedToId);
              const escalatedAt = getEscalatedAt(complaint);
              const waitingMs = Math.max(0, now - escalatedAt);
              const overdue = isOverdue(waitingMs);
              const note = getEscalationEntry(complaint)?.note;

              return (
                <tr key={complaint.id} className="align-top hover:bg-[#F9FBFC]">
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#102F46]">
                    {complaint.reference}
                  </td>

                  <td className="max-w-[300px] px-5 py-4">
                    <p className="truncate text-[#263F51]" title={complaint.description}>
                      {complaint.description}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#6F7F8A]" title={note}>
                      {complaint.category}
                      {note ? ` · ${note}` : ""}
                    </p>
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
                      <span className="inline-flex items-center gap-2 font-medium text-[#B4540A]">
                        <span className="h-2 w-2 rounded-full bg-[#F2A33A]" aria-hidden="true" />
                        Unassigned
                      </span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-[#6F7F8A]">
                    {formatDateTime(new Date(escalatedAt).toISOString())}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    <span
                      className={`font-semibold ${
                        overdue ? "text-[#9B2C20]" : "text-[#263F51]"
                      }`}
                    >
                      {formatWaiting(waitingMs)}
                    </span>
                    {overdue && (
                      <span className="ml-2 rounded-full bg-[#FDECEA] px-2 py-0.5 text-xs font-semibold text-[#9B2C20]">
                        Overdue
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/complaints/${complaint.id}`}
                      aria-label={`Review escalated complaint ${complaint.reference}`}
                      className="inline-block rounded-md border border-[#C9D6DE] px-3 py-1.5 text-xs font-semibold text-[#087E9A] transition hover:border-[#087E9A] hover:bg-[#F0FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="border-t border-[#E4EBF0] px-5 py-3 text-sm text-[#5F6F7B]">
        Showing {complaints.length} escalated {complaints.length === 1 ? "complaint" : "complaints"}
      </p>
    </section>
  );
}

export default EscalatedTable;
