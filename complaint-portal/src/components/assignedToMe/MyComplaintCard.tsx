import { Link } from "react-router-dom";
import { IoArrowForwardOutline } from "react-icons/io5";

import type { Complaint, ComplaintPriority } from "../../types/complaints";
import { getProgress, getStepState, progressSteps } from "../../utils/complaintHelpers";
import { formatDate } from "../../utils/formatDate";
import { PriorityBadge, StatusBadge } from "../complaints/Badges";

// Left edge colour makes urgent work easy to spot when scanning
const priorityEdge: Record<ComplaintPriority, string> = {
  Critical: "border-l-[#C0392B]",
  High: "border-l-[#E07B24]",
  Medium: "border-l-[#8B6BD6]",
  Low: "border-l-[#C5D3DC]",
};

function MyComplaintCard({ complaint }: { complaint: Complaint }) {
  const progress = getProgress(complaint);
  const stage = progressSteps[getStepState(complaint).lastIndexOf(true)];
  const resolved = complaint.status === "Resolved";

  return (
    <article
      className={`flex flex-col rounded-2xl border border-l-4 border-[#E4EBF0] bg-white p-5 shadow-sm ${
        priorityEdge[complaint.priority]
      } ${resolved ? "opacity-90" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto text-sm font-bold text-[#102F46]">{complaint.reference}</h3>
        <StatusBadge status={complaint.status} />
        <PriorityBadge priority={complaint.priority} />
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#263F51]">
        {complaint.description}
      </p>

      <p className="mt-2 text-xs text-[#6F7F8A]">
        {complaint.category} · Received {formatDate(complaint.receivedAt)}
      </p>

      <div className="mt-5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-[#4F6270]">{stage}</span>
          <span className="text-[#6F7F8A]">{progress}%</span>
        </div>

        <div
          role="progressbar"
          aria-label={`Progress for ${complaint.reference}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-1.5 overflow-hidden rounded-full bg-[#EEF2F5]"
        >
          <div
            className={`h-full rounded-full ${resolved ? "bg-[#1E8E5A]" : "bg-[#159BB4]"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <Link
        to={`/complaints/${complaint.id}`}
        state={{ from: "/assigned-to-me" }}
        aria-label={`View progress for ${complaint.reference}`}
        className="group mt-5 inline-flex items-center gap-2 self-start rounded text-sm font-semibold text-[#087E9A] hover:text-[#066780] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
      >
        View progress
        <IoArrowForwardOutline
          size={16}
          className="transition group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </article>
  );
}

export default MyComplaintCard;
