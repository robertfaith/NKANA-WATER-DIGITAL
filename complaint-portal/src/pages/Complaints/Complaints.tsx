import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import PageBanner from "../../components/layout/PageBanner";
import ComplaintFilters from "../../components/complaints/ComplaintFilters";
import ComplaintStats from "../../components/complaints/ComplaintStats";
import ComplaintsByCategory from "../../components/complaints/ComplaintsByCategory";
import ComplaintsTable from "../../components/complaints/ComplaintsTable";

import { dateRanges, statusFilters } from "../../data/complaintsData";
import { useMyStaffId, useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import { buildCategoryShares, buildComplaintStats } from "../../utils/complaintStats";
import type { DateRange, StatusFilter } from "../../types/complaints";

import bannerImage from "../../assets/slide45.jfif";

const complaintsPageLoadedAt = Date.now();

function Complaints() {
  const allComplaints = useVisibleComplaints();
  const myStaffId = useMyStaffId();
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();

  const [status, setStatus] = useState<StatusFilter>("All");
  const [range, setRange] = useState<DateRange>("90d");
  const [unassignedOnly, setUnassignedOnly] = useState(false);

  // Complaints inside the chosen date range, newest first
  const inRange = useMemo(() => {
    const days = dateRanges.find((item) => item.key === range)?.days ?? 90;
    const cutoff = complaintsPageLoadedAt - days * 86_400_000;

    return allComplaints
      .filter((complaint) => new Date(complaint.receivedAt).getTime() >= cutoff)
      .sort(
        (a, b) =>
          new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()
      );
  }, [allComplaints, range]);

  const unassignedCount = inRange.filter(
    (complaint) => complaint.assignedToId === null && complaint.status !== "Resolved"
  ).length;

  const searched = searchQuery
    ? inRange.filter((complaint) =>
        [
          complaint.reference,
          complaint.description,
          complaint.category,
          complaint.status,
          complaint.priority,
        ].some((value) => value.toLowerCase().includes(searchQuery))
      )
    : inRange;

  const base = unassignedOnly
    ? searched.filter((complaint) => complaint.assignedToId === null)
    : searched;

  const counts = useMemo(
    () =>
      statusFilters.reduce(
        (result, filter) => ({
          ...result,
          [filter]:
            filter === "All"
              ? base.length
              : base.filter((complaint) => complaint.status === filter).length,
        }),
        {} as Record<StatusFilter, number>
      ),
    [base]
  );

  const visible =
    status === "All" ? base : base.filter((complaint) => complaint.status === status);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="Complaints Management"
        subtitle="Track, assign and follow up on all customer complaints"
        image={bannerImage}
      />

      <ComplaintStats stats={buildComplaintStats(allComplaints, myStaffId, complaintsPageLoadedAt)} />

      <div className="space-y-4">
        <ComplaintFilters
          status={status}
          onStatusChange={setStatus}
          counts={counts}
          range={range}
          onRangeChange={setRange}
          unassignedOnly={unassignedOnly}
          onUnassignedChange={setUnassignedOnly}
          unassignedCount={unassignedCount}
        />

        {/* key resets the table to page 1 whenever a filter changes */}
        <ComplaintsTable
          key={`${status}-${range}-${unassignedOnly}-${searchQuery}`}
          complaints={visible}
        />
      </div>

      <ComplaintsByCategory data={buildCategoryShares(allComplaints)} />
    </div>
  );
}

export default Complaints;
