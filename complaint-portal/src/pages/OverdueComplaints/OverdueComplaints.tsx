import { useState } from "react";

import SelectFilter from "../../components/common/SelectFilter";
import { card } from "../../components/common/styles";
import ComplaintsTable from "../../components/complaints/ComplaintsTable";
import PageBanner from "../../components/layout/PageBanner";
import { branches, getBranch } from "../../data/branchData";
import { useSlaTargets } from "../../data/slaStore";
import { useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import {
  delayCategories,
  delayLabels,
  getDelayState,
  latestDelay,
  type DelayState,
} from "../../utils/delays";

import bannerImage from "../../assets/slide45.jfif";

const states: DelayState[] = ["needed", "expired", "rejected", "pending", "accepted", "unassigned"];

/** Every late complaint and why it is late. */
export default function OverdueComplaints() {
  const complaints = useVisibleComplaints();
  const targets = useSlaTargets();
  const [now] = useState(() => Date.now());
  const [branch, setBranch] = useState("All");
  const [explanation, setExplanation] = useState("All");
  const [reason, setReason] = useState("All");

  const inBranch = complaints
    .map((complaint) => ({ complaint, state: getDelayState(complaint, targets, now) }))
    .filter(({ state }) => state !== "none")
    .filter(({ complaint }) => branch === "All" || getBranch(complaint.id) === branch);

  const visible = inBranch
    .filter(({ state }) => explanation === "All" || delayLabels[state] === explanation)
    .filter(({ complaint }) => reason === "All" || latestDelay(complaint)?.category === reason)
    .map(({ complaint }) => complaint)
    .sort((a, b) => new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime());

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="Overdue Complaints"
        subtitle="Complaints past their target, who has them and why they are late"
        image={bannerImage}
      />

      <section aria-label="Overdue complaints by explanation" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        {states.map((state) => (
          <div key={state} className={card}>
            <p className="text-2xl font-bold text-[#102F46]">
              {inBranch.filter((item) => item.state === state).length}
            </p>
            <p className="mt-1 text-xs text-[#6F7F8A]">{delayLabels[state]}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm">
        <SelectFilter label="Branch" value={branch} onChange={setBranch} options={["All", ...branches]} />
        <SelectFilter
          label="Explanation"
          value={explanation}
          onChange={setExplanation}
          options={["All", ...states.map((state) => delayLabels[state])]}
        />
        <SelectFilter label="Reason" value={reason} onChange={setReason} options={["All", ...delayCategories]} />
      </div>

      <ComplaintsTable
        key={`${branch}-${explanation}-${reason}`}
        complaints={visible}
        actionLabel="Open"
        origin={{ from: "/overdue-complaints", label: "Overdue Complaints" }}
        emptyMessage={inBranch.length === 0 ? "No complaints are past their target." : undefined}
        showBranch
        showDelay
      />
    </div>
  );
}
