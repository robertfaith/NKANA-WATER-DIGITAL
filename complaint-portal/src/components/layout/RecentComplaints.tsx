import { Link } from "react-router-dom";

import type { ComplaintStatus, RecentComplaint } from "../../types/dashboard";

const statusStyles: Record<ComplaintStatus, string> = {
  Pending: "bg-[#FCF1DC] text-[#8A5A00]",
  "In Progress": "bg-[#DDF3F7] text-[#066780]",
  Resolved: "bg-[#E4F5EC] text-[#17724A]",
  Escalated: "bg-[#FDECEA] text-[#9B2C20]",
};

function RecentComplaints({ complaints }: { complaints: RecentComplaint[] }) {
  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
      <div className="flex items-center justify-between px-4 py-4">
        <h2 className="text-base font-semibold text-[#102F46]">
          Recent complaints
        </h2>
        <Link
          to="/complaints"
          className="rounded text-sm font-semibold text-[#087E9A] hover:text-[#066780] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
        >
          View all
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-y border-[#E4EBF0] bg-[#F7F9FB] text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]">
              <th scope="col" className="px-4 py-3 first:pl-5">Reference</th>
              <th scope="col" className="px-4 py-3 first:pl-5">Description</th>
              <th scope="col" className="px-4 py-3 first:pl-5">Status</th>
              <th scope="col" className="px-4 py-3 first:pl-5">Received</th>
              <th scope="col" className="px-4 py-3 pr-5 text-right">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EEF2F5]">
            {complaints.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-sm text-[#6F7F8A]">
                  No complaints match the selected filters.
                </td>
              </tr>
            )}
            {complaints.map((complaint) => (
              <tr key={complaint.id} className="hover:bg-[#F9FBFC]">
                <td className="whitespace-nowrap py-4 pl-5 pr-4 font-semibold text-[#102F46]">
                  {complaint.reference}
                </td>
                <td className="max-w-[220px] truncate px-4 py-4 text-[#4F6270]">
                  {complaint.description}
                </td>
                <td className="px-4 py-4">
                  <span
                    className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[complaint.status]}`}
                  >
                    {complaint.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-[#6F7F8A]">
                  {complaint.receivedAt}
                </td>
                <td className="py-4 pl-4 pr-5 text-right">
                  <Link
                    to={`/complaints/${complaint.id}`}
                    aria-label={`View complaint ${complaint.reference}`}
                    className="rounded-md border border-[#C9D6DE] px-3 py-1.5 text-xs font-semibold text-[#087E9A] transition hover:border-[#087E9A] hover:bg-[#F0FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default RecentComplaints;
