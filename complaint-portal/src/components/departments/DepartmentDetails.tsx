import { Link } from "react-router-dom";

import type { ComplaintPriority } from "../../types/complaints";
import { getInitials, getProgress } from "../../utils/complaintHelpers";
import type { DepartmentStats } from "../../utils/departmentStats";
import { PriorityBadge, StatusBadge } from "../complaints/Badges";

const priorityRank: Record<ComplaintPriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

function DepartmentDetails({ stats }: { stats: DepartmentStats }) {
  const maxActive = Math.max(1, ...stats.staff.map((member) => member.active));

  // Active complaints for this department, most urgent first
  const activeComplaints = stats.staff
    .flatMap((member) =>
      member.complaints
        .filter((complaint) => complaint.status !== "Resolved")
        .map((complaint) => ({ complaint, assignee: member.staff.name }))
    )
    .sort(
      (a, b) =>
        priorityRank[a.complaint.priority] - priorityRank[b.complaint.priority] ||
        new Date(b.complaint.receivedAt).getTime() -
          new Date(a.complaint.receivedAt).getTime()
    );

  return (
    <div className="space-y-6">
      {/* Staff workload */}
      <section className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
        <div className="px-5 py-4">
          <h2 className="text-base font-semibold text-[#102F46]">
            {stats.department}: staff workload
          </h2>
        </div>

        {stats.staff.length === 0 ? (
          <p className="border-t border-[#E4EBF0] px-5 py-10 text-center text-sm text-[#6F7F8A]">
            No staff are listed in this department yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-y border-[#E4EBF0] bg-[#F7F9FB] text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]">
                  <th scope="col" className="px-5 py-3">Staff member</th>
                  <th scope="col" className="px-5 py-3">Active</th>
                  <th scope="col" className="px-5 py-3">Escalated</th>
                  <th scope="col" className="px-5 py-3">Resolved</th>
                  <th scope="col" className="px-5 py-3">Workload</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EEF2F5]">
                {stats.staff.map((member) => (
                  <tr key={member.staff.id} className="hover:bg-[#F9FBFC]">
                    <td className="px-5 py-4">
                      <span className="flex items-center gap-3">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DDF3F7] text-xs font-bold text-[#066780]"
                          aria-hidden="true"
                        >
                          {getInitials(member.staff.name)}
                        </span>
                        <span>
                          <span className="block font-semibold text-[#102F46]">
                            {member.staff.name}
                          </span>
                          <span className="block text-xs text-[#6F7F8A]">
                            {member.staff.role}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="px-5 py-4 font-semibold text-[#102F46]">{member.active}</td>
                    <td
                      className={`px-5 py-4 font-semibold ${
                        member.escalated > 0 ? "text-[#9B2C20]" : "text-[#6F7F8A]"
                      }`}
                    >
                      {member.escalated}
                    </td>
                    <td className="px-5 py-4 text-[#17724A]">{member.resolved}</td>
                    <td className="px-5 py-4">
                      <div
                        role="progressbar"
                        aria-label={`Active workload for ${member.staff.name}`}
                        aria-valuemin={0}
                        aria-valuemax={maxActive}
                        aria-valuenow={member.active}
                        className="h-1.5 w-32 overflow-hidden rounded-full bg-[#EEF2F5]"
                      >
                        <div
                          className="h-full rounded-full bg-[#159BB4]"
                          style={{ width: `${(member.active / maxActive) * 100}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active complaints */}
      <section className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
        <div className="px-5 py-4">
          <h2 className="text-base font-semibold text-[#102F46]">
            Active complaints in {stats.department}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-y border-[#E4EBF0] bg-[#F7F9FB] text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]">
                <th scope="col" className="px-5 py-3">Reference</th>
                <th scope="col" className="px-5 py-3">Description</th>
                <th scope="col" className="px-5 py-3">Priority</th>
                <th scope="col" className="px-5 py-3">Status</th>
                <th scope="col" className="px-5 py-3">Assigned To</th>
                <th scope="col" className="px-5 py-3">Progress</th>
                <th scope="col" className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EEF2F5]">
              {activeComplaints.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-[#6F7F8A]">
                    No active complaints in this department.
                  </td>
                </tr>
              )}

              {activeComplaints.map(({ complaint, assignee }) => {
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
                    <td className="px-5 py-4">
                      <PriorityBadge priority={complaint.priority} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={complaint.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-[#263F51]">{assignee}</td>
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
                            className="h-full rounded-full bg-[#159BB4]"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-[#6F7F8A]">{progress}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/complaints/${complaint.id}`}
                        aria-label={`View complaint ${complaint.reference}`}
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
      </section>
    </div>
  );
}

export default DepartmentDetails;
