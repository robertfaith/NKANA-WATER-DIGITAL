import { useState } from "react";
import { Link } from "react-router-dom";
import { IoChevronBackOutline, IoChevronForwardOutline } from "react-icons/io5";

import { staffById } from "../../data/complaintsData";
import type { Complaint } from "../../types/complaints";
import { getBranch } from "../../data/branchData";
import { useSlaTargets } from "../../data/slaStore";
import { getDelayState } from "../../utils/delays";
import { getInitials, getProgress } from "../../utils/complaintHelpers";
import { formatDate } from "../../utils/formatDate";
import { PriorityBadge, StatusBadge } from "./Badges";
import DelayBadge from "./DelayBadge";

const PAGE_SIZE = 8;

interface ComplaintsTableProps {
  complaints: Complaint[];
  /** Button text. Defaults to "View", or "Assign" when nobody has it. */
  actionLabel?: string;
  /** Where the "Back" link on the details page returns to. */
  origin?: { from: string; label: string };
  emptyMessage?: string;
  showBranch?: boolean;
  /** Adds a column saying why late complaints are late. */
  showDelay?: boolean;
}

function ComplaintsTable({
  complaints,
  actionLabel,
  origin,
  emptyMessage = "No complaints match these filters.",
  showBranch = false,
  showDelay = false,
}: ComplaintsTableProps) {
  const [page, setPage] = useState(1);
  const targets = useSlaTargets();
  const [now] = useState(() => Date.now());

  const totalPages = Math.max(1, Math.ceil(complaints.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const rows = complaints.slice(start, start + PAGE_SIZE);

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E4EBF0] bg-[#F7F9FB] text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]">
              <th scope="col" className="px-5 py-3">Reference</th>
              <th scope="col" className="px-5 py-3">Description</th>
              {showBranch && <th scope="col" className="px-5 py-3">Branch</th>}
              <th scope="col" className="px-5 py-3">Category</th>
              <th scope="col" className="px-5 py-3">Status</th>
              <th scope="col" className="px-5 py-3">Priority</th>
              <th scope="col" className="px-5 py-3">Assigned To</th>
              <th scope="col" className="px-5 py-3">Progress</th>
              {showDelay && <th scope="col" className="px-5 py-3">Reason for delay</th>}
              <th scope="col" className="px-5 py-3">Received</th>
              <th scope="col" className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EEF2F5]">
            {rows.length === 0 && (
              <tr>
                <td colSpan={9 + Number(showBranch) + Number(showDelay)} className="px-5 py-12 text-center text-[#6F7F8A]">
                  {emptyMessage}
                </td>
              </tr>
            )}

            {rows.map((complaint) => {
              const assignee = staffById(complaint.assignedToId);
              const progress = getProgress(complaint);

              return (
                <tr key={complaint.id} className="hover:bg-[#F9FBFC]">
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#102F46]">
                    {complaint.reference}
                  </td>
                  <td
                    className="max-w-[260px] truncate px-5 py-4 text-[#4F6270]"
                    title={complaint.description}
                  >
                    {complaint.description}
                  </td>
                  {showBranch && (
                    <td className="whitespace-nowrap px-5 py-4 text-[#4F6270]">
                      {getBranch(complaint.id)}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-5 py-4 text-[#4F6270]">
                    {complaint.category}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={complaint.status} />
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
                        <div
                          className={`h-full rounded-full ${
                            progress === 100 ? "bg-[#1E8E5A]" : "bg-[#159BB4]"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-[#6F7F8A]">{progress}%</span>
                    </div>
                  </td>
                  {showDelay && (
                    <td className="px-5 py-4">
                      <DelayBadge
                        complaint={complaint}
                        state={getDelayState(complaint, targets, now)}
                      />
                    </td>
                  )}
                  <td className="whitespace-nowrap px-5 py-4 text-[#6F7F8A]">
                    {formatDate(complaint.receivedAt)}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      to={`/complaints/${complaint.id}`}
                      state={origin}
                      aria-label={`View complaint ${complaint.reference}`}
                      className="inline-block rounded-md border border-[#C9D6DE] px-3 py-1.5 text-xs font-semibold text-[#087E9A] transition hover:border-[#087E9A] hover:bg-[#F0FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
                    >
                      {actionLabel ?? (assignee ? "View" : "Assign")}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4EBF0] px-5 py-3 text-sm text-[#5F6F7B]">
        <p>
          {complaints.length === 0
            ? "Showing 0 complaints"
            : `Showing ${start + 1}–${start + rows.length} of ${complaints.length} complaints`}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage(currentPage - 1)}
            disabled={currentPage === 1}
            aria-label="Previous page"
            className="rounded-md border border-[#C9D6DE] p-2 text-[#263F51] transition hover:bg-[#F1F5F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <IoChevronBackOutline size={16} />
          </button>

          <span className="min-w-[72px] text-center text-xs font-medium">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            onClick={() => setPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            aria-label="Next page"
            className="rounded-md border border-[#C9D6DE] p-2 text-[#263F51] transition hover:bg-[#F1F5F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <IoChevronForwardOutline size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}

export default ComplaintsTable;
