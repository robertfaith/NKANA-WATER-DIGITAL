import { staffById } from "../../data/complaintsData";
import type { Complaint } from "../../types/complaints";
import { formatDate } from "../../utils/formatDate";
import { PriorityBadge, StatusBadge } from "../complaints/Badges";

function ComplaintSummary({ complaint }: { complaint: Complaint }) {
  const assignee = staffById(complaint.assignedToId);

  const details = [
    { label: "Category", value: complaint.category },
    { label: "Date received", value: formatDate(complaint.receivedAt) },
    { label: "Assigned to", value: assignee?.name ?? "Unassigned" },
    { label: "Department", value: assignee?.department ?? "Not yet routed" },
  ];

  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold tracking-tight text-[#102F46] sm:text-2xl">
          {complaint.reference}
        </h1>
        <StatusBadge status={complaint.status} />
        <PriorityBadge priority={complaint.priority} />
      </div>

      <p className="mt-4 text-base leading-7 text-[#263F51]">{complaint.description}</p>

      <dl className="mt-6 grid gap-x-8 gap-y-4 border-t border-[#EEF2F5] pt-5 sm:grid-cols-2">
        {details.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs font-medium uppercase tracking-wide text-[#6F7F8A]">
              {label}
            </dt>
            <dd
              className={`mt-1 text-sm font-semibold ${
                value === "Unassigned" ? "text-[#B4540A]" : "text-[#102F46]"
              }`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default ComplaintSummary;
