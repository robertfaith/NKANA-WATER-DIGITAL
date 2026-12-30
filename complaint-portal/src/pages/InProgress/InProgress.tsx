import { useMemo, useState } from "react";

import PageBanner from "../../components/layout/PageBanner";
import InProgressFilters, {
  priorityFilters,
  type CategoryFilter,
  type InProgressSort,
  type PriorityFilter,
  type Scope,
} from "../../components/inProgress/InProgressFilters";
import InProgressSummary from "../../components/inProgress/InProgressSummary";
import InProgressTable from "../../components/inProgress/InProgressTable";

import { useAuth } from "../../context/AuthContext";
import { useComplaints } from "../../data/complaintsStore";
import type { Complaint, ComplaintPriority } from "../../types/complaints";
import { formatElapsed, getStartedAt, isStalled } from "../../utils/inProgress";

import bannerImage from "../../assets/slide45.jfif";

const priorityRank: Record<ComplaintPriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

function sortComplaints(list: Complaint[], sort: InProgressSort): Complaint[] {
  return [...list].sort((a, b) => {
    const startedA = getStartedAt(a);
    const startedB = getStartedAt(b);

    if (sort === "recent") return startedB - startedA;
    if (sort === "priority") {
      return priorityRank[a.priority] - priorityRank[b.priority] || startedA - startedB;
    }
    // Longest in progress first
    return startedA - startedB;
  });
}

function InProgress() {
  const { user } = useAuth();
  const allComplaints = useComplaints();

  const myStaffRecordId = user?.staffRecordId;

  const [scope, setScope] = useState<Scope>(myStaffRecordId ? "mine" : "all");
  const [priority, setPriority] = useState<PriorityFilter>("All");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [sort, setSort] = useState<InProgressSort>("longest");

  const [now] = useState(() => Date.now());

  // Everything in progress for the chosen scope (summary and priority counts use this)
  const scoped = useMemo(
    () =>
      allComplaints.filter(
        (complaint) =>
          complaint.status === "In Progress" &&
          (scope === "all" || complaint.assignedToId === myStaffRecordId)
      ),
    [allComplaints, scope, myStaffRecordId]
  );

  const inCategory = useMemo(
    () => (category === "All" ? scoped : scoped.filter((complaint) => complaint.category === category)),
    [scoped, category]
  );

  const counts = useMemo(
    () =>
      priorityFilters.reduce(
        (result, filter) => ({
          ...result,
          [filter]:
            filter === "All"
              ? inCategory.length
              : inCategory.filter((complaint) => complaint.priority === filter).length,
        }),
        {} as Record<PriorityFilter, number>
      ),
    [inCategory]
  );

  const visible = sortComplaints(
    priority === "All" ? inCategory : inCategory.filter((complaint) => complaint.priority === priority),
    sort
  );

  const elapsedList = scoped.map((complaint) => Math.max(0, now - getStartedAt(complaint)));
  const averageElapsed =
    elapsedList.length === 0
      ? null
      : formatElapsed(elapsedList.reduce((sum, value) => sum + value, 0) / elapsedList.length);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="In Progress"
        subtitle="Complaints that are being worked on right now"
        image={bannerImage}
      />

      <InProgressSummary
        total={scoped.length}
        urgent={scoped.filter((c) => c.priority === "Critical" || c.priority === "High").length}
        stalled={elapsedList.filter(isStalled).length}
        averageElapsed={averageElapsed}
      />

      <div className="space-y-4">
        <InProgressFilters
          scope={scope}
          onScopeChange={setScope}
          canFilterMine={Boolean(myStaffRecordId)}
          priority={priority}
          onPriorityChange={setPriority}
          counts={counts}
          category={category}
          onCategoryChange={setCategory}
          sort={sort}
          onSortChange={setSort}
        />

        <InProgressTable complaints={visible} now={now} />
      </div>
    </div>
  );
}

export default InProgress;
