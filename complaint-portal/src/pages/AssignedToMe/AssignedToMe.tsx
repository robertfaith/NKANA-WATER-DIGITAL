import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IoArrowBackOutline } from "react-icons/io5";

import PageBanner from "../../components/layout/PageBanner";
import MyComplaintCard from "../../components/assignedToMe/MyComplaintCard";
import MyComplaintsFilters, {
  myStatusFilters,
  type MyStatusFilter,
  type SortKey,
} from "../../components/assignedToMe/MyComplaintsFilters";
import MyWorkSummary from "../../components/assignedToMe/MyWorkSummary";

import { useMyStaffId } from "../../hooks/useVisibleComplaints";
import { useComplaints } from "../../data/complaintsStore";
import type { Complaint, ComplaintPriority } from "../../types/complaints";

import bannerImage from "../../assets/slide45.jfif";

const priorityRank: Record<ComplaintPriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const time = (complaint: Complaint) => new Date(complaint.receivedAt).getTime();

function sortComplaints(list: Complaint[], sort: SortKey): Complaint[] {
  return [...list].sort((a, b) => {
    if (sort === "newest") return time(b) - time(a);
    if (sort === "oldest") return time(a) - time(b);

    // Priority: unresolved first, then most urgent, then newest
    const resolvedDiff =
      Number(a.status === "Resolved") - Number(b.status === "Resolved");
    if (resolvedDiff !== 0) return resolvedDiff;

    return priorityRank[a.priority] - priorityRank[b.priority] || time(b) - time(a);
  });
}

function AssignedToMe() {
  const allComplaints = useComplaints();
  const currentStaffId = useMyStaffId();

  const [status, setStatus] = useState<MyStatusFilter>("All");
  const [sort, setSort] = useState<SortKey>("priority");

  const mine = useMemo(
    () => allComplaints.filter((complaint) => complaint.assignedToId === currentStaffId),
    [allComplaints, currentStaffId]
  );

  const counts = useMemo(
    () =>
      myStatusFilters.reduce(
        (result, filter) => ({
          ...result,
          [filter]:
            filter === "All"
              ? mine.length
              : mine.filter((complaint) => complaint.status === filter).length,
        }),
        {} as Record<MyStatusFilter, number>
      ),
    [mine]
  );

  const visible = useMemo(
    () =>
      sortComplaints(
        status === "All" ? mine : mine.filter((complaint) => complaint.status === status),
        sort
      ),
    [mine, status, sort]
  );

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <Link
        to="/complaints"
        className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-[#087E9A] hover:text-[#066780] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
      >
        <IoArrowBackOutline size={18} aria-hidden="true" />
        Back to Complaints
      </Link>

      <PageBanner
        title="Assigned to Me"
        subtitle="Complaints you are responsible for and how each one is progressing"
        image={bannerImage}
      />

      <MyWorkSummary complaints={mine} />

      <div className="space-y-4">
        <MyComplaintsFilters
          status={status}
          onStatusChange={setStatus}
          counts={counts}
          sort={sort}
          onSortChange={setSort}
        />

        {visible.length === 0 ? (
          <section className="rounded-2xl border border-[#E4EBF0] bg-white p-10 text-center shadow-sm">
            <h2 className="text-base font-semibold text-[#102F46]">
              {mine.length === 0 ? "Nothing assigned to you yet" : "No complaints in this view"}
            </h2>
            <p className="mt-2 text-sm text-[#5F6F7B]">
              {mine.length === 0
                ? "Complaints assigned to you will appear here."
                : "Try a different status filter."}
            </p>
          </section>
        ) : (
          <>
            <p className="text-sm text-[#5F6F7B]" aria-live="polite">
              Showing {visible.length} of {mine.length} complaints
            </p>

            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {visible.map((complaint) => (
                <MyComplaintCard key={complaint.id} complaint={complaint} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default AssignedToMe;
