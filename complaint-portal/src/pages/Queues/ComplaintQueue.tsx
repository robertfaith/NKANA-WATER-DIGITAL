import { useState } from "react";

import SelectFilter from "../../components/common/SelectFilter";
import { inputClass } from "../../components/common/styles";
import ComplaintsTable from "../../components/complaints/ComplaintsTable";
import PageBanner from "../../components/layout/PageBanner";
import { staffById } from "../../data/complaintsData";
import { useSlaTargets } from "../../data/slaStore";
import { departmentOptions } from "../../data/staffOptions";
import { useMyStaffId, useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import { priorities } from "../../utils/reportStats";
import type { QueueConfig } from "./queues";

import bannerImage from "../../assets/slide45.jfif";

const time = (iso: string) => new Date(iso).getTime();

function ComplaintQueue({ queue }: { queue: QueueConfig }) {
  const complaints = useVisibleComplaints();
  const myStaffId = useMyStaffId();
  const targets = useSlaTargets();
  const [now] = useState(() => Date.now());
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("All");
  const [department, setDepartment] = useState("All");

  const showDepartment = queue.path === "department-complaints";
  const inQueue = complaints.filter((c) => queue.includes(c, { myStaffId, targets, now }));
  const query = search.trim().toLowerCase();

  const visible = inQueue
    .filter((c) => priority === "All" || c.priority === priority)
    .filter((c) => department === "All" || staffById(c.assignedToId)?.department === department)
    .filter(
      (c) =>
        !query ||
        [c.reference, c.description, c.category].some((v) => v.toLowerCase().includes(query))
    )
    .sort((a, b) => time(b.receivedAt) - time(a.receivedAt));

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title={queue.title} subtitle={queue.subtitle} image={bannerImage} />

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm">
        <input
          type="search"
          aria-label={`Search ${queue.title}`}
          placeholder="Search this list"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={`${inputClass} sm:max-w-xs`}
        />
        <SelectFilter
          label="Priority"
          value={priority}
          onChange={setPriority}
          options={["All", ...priorities]}
        />
        {showDepartment && (
          <SelectFilter
            label="Department"
            value={department}
            onChange={setDepartment}
            options={["All", ...departmentOptions]}
          />
        )}
      </div>

      <ComplaintsTable
        key={`${query}-${priority}-${department}`}
        complaints={visible}
        actionLabel={queue.actionLabel}
        showDelay={queue.showDelay}
        origin={{ from: `/${queue.path}`, label: queue.title }}
        emptyMessage={inQueue.length === 0 ? queue.emptyMessage : undefined}
      />
    </div>
  );
}

export default ComplaintQueue;
