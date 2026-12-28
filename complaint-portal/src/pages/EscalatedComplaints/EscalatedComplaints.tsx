import { useMemo, useState } from "react";

import PageBanner from "../../components/layout/PageBanner";
import EscalatedFilters, {
  priorityFilters,
  type EscalatedSort,
  type PriorityFilter,
} from "../../components/escalated/EscalatedFilters";
import EscalatedSummary from "../../components/escalated/EscalatedSummary";
import EscalatedTable from "../../components/escalated/EscalatedTable";

import { useComplaints } from "../../data/complaintsStore";
import type { Complaint, ComplaintPriority } from "../../types/complaints";
import { getEscalatedAt, isOverdue } from "../../utils/escalation";

import bannerImage from "../../assets/slide45.jfif";

const priorityRank: Record<ComplaintPriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

function sortEscalated(list: Complaint[], sort: EscalatedSort): Complaint[] {
  return [...list].sort((a, b) => {
    const escalatedA = getEscalatedAt(a);
    const escalatedB = getEscalatedAt(b);

    if (sort === "recent") return escalatedB - escalatedA;
    if (sort === "priority") {
      return priorityRank[a.priority] - priorityRank[b.priority] || escalatedA - escalatedB;
    }
    // Longest waiting first
    return escalatedA - escalatedB;
  });
}

const escalatedPageLoadedAt = Date.now();

function EscalatedComplaints() {
  const allComplaints = useComplaints();

  const [priority, setPriority] = useState<PriorityFilter>("All");
  const [sort, setSort] = useState<EscalatedSort>("waiting");

  const now = escalatedPageLoadedAt;

  const escalated = useMemo(
    () => allComplaints.filter((complaint) => complaint.status === "Escalated"),
    [allComplaints]
  );

  const counts = useMemo(
    () =>
      priorityFilters.reduce(
        (result, filter) => ({
          ...result,
          [filter]:
            filter === "All"
              ? escalated.length
              : escalated.filter((complaint) => complaint.priority === filter).length,
        }),
        {} as Record<PriorityFilter, number>
      ),
    [escalated]
  );

  const overdueCount = escalated.filter((complaint) =>
    isOverdue(now - getEscalatedAt(complaint))
  ).length;

  const visible = sortEscalated(
    priority === "All"
      ? escalated
      : escalated.filter((complaint) => complaint.priority === priority),
    sort
  );

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="Escalated Complaints"
        subtitle="Complaints that need supervisor attention"
        image={bannerImage}
      />

      <EscalatedSummary
        total={escalated.length}
        critical={counts.Critical}
        overdue={overdueCount}
      />

      <div className="space-y-4">
        <EscalatedFilters
          priority={priority}
          onPriorityChange={setPriority}
          counts={counts}
          sort={sort}
          onSortChange={setSort}
        />

        <EscalatedTable complaints={visible} now={now} />
      </div>
    </div>
  );
}

export default EscalatedComplaints;
