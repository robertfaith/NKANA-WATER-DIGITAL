import { useState } from "react";

import SelectFilter from "../../components/common/SelectFilter";
import { card } from "../../components/common/styles";
import ComplaintsTable from "../../components/complaints/ComplaintsTable";
import PageBanner from "../../components/layout/PageBanner";
import { branches, getBranch } from "../../data/branchData";
import { dateRanges } from "../../data/complaintsData";
import { useSlaTargets } from "../../data/slaStore";
import { useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import { rankBranches, type RankBy } from "../../utils/branchRanking";
import { getDelayState } from "../../utils/delays";
import { categories, priorities } from "../../utils/reportStats";

import bannerImage from "../../assets/slide45.jfif";

const rankOptions: Record<string, RankBy> = {
  "Not resolved": "active",
  "All complaints": "total",
  Overdue: "overdue",
};
const measureText: Record<RankBy, string> = {
  active: "not resolved",
  total: "complaints",
  overdue: "overdue",
};

/** Which branch has the most complaints, then that branch's complaints with who has them and how far they are. */
export default function BranchRanking() {
  const complaints = useVisibleComplaints();
  const targets = useSlaTargets();
  const [now] = useState(() => Date.now());
  const [rankLabel, setRankLabel] = useState("Not resolved");
  const [period, setPeriod] = useState("Last 90 Days");
  const [category, setCategory] = useState("All");
  const [priority, setPriority] = useState("All");
  /** Null follows whichever branch is leading. */
  const [picked, setPicked] = useState<string | null>(null);

  const rankBy = rankOptions[rankLabel];
  const days = dateRanges.find((range) => range.label === period)?.days ?? 90;
  const isOverdue = (c: (typeof complaints)[number]) => getDelayState(c, targets, now) !== "none";

  const filtered = complaints
    .filter((c) => new Date(c.receivedAt).getTime() >= now - days * 86_400_000)
    .filter((c) => category === "All" || c.category === category)
    .filter((c) => priority === "All" || c.priority === priority);

  const rows = rankBranches(filtered, branches, getBranch, isOverdue, rankBy);
  const highest = rows[0][rankBy];
  const leaders = rows.filter((row) => row.rank === 1);
  const selected = rows.find((row) => row.branch === picked) ?? rows[0];

  const shown = selected.complaints
    .filter((c) => (rankBy === "active" ? c.status !== "Resolved" : rankBy === "overdue" ? isOverdue(c) : true))
    .sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="Complaints by Branch"
        subtitle="See which branch has the most complaints and who is working on them"
        image={bannerImage}
      />

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm">
        <SelectFilter label="Rank by" value={rankLabel} onChange={setRankLabel} options={Object.keys(rankOptions)} />
        <SelectFilter label="Period" value={period} onChange={setPeriod} options={dateRanges.map((r) => r.label)} />
        <SelectFilter label="Category" value={category} onChange={setCategory} options={["All", ...categories]} />
        <SelectFilter label="Priority" value={priority} onChange={setPriority} options={["All", ...priorities]} />
      </div>

      <section className={card}>
        <h2 className="text-base font-semibold text-[#102F46]" aria-live="polite">
          {highest === 0
            ? "No complaints match these filters"
            : leaders.length === 1
              ? `${leaders[0].branch} has the most, with ${highest} ${measureText[rankBy]}`
              : `${leaders.map((row) => row.branch).join(" and ")} are level, with ${highest} ${measureText[rankBy]} each`}
        </h2>
        <p className="mt-1 text-sm text-[#6F7F8A]">Select a branch to see its complaints.</p>

        <ol className="mt-5 space-y-2">
          {rows.map((row) => {
            const active = row.branch === selected.branch;
            const width = highest === 0 ? 0 : (row[rankBy] / highest) * 100;

            return (
              <li key={row.branch}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPicked(row.branch)}
                  className={`w-full rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 ${
                    active ? "border-[#159BB4] bg-[#F0FAFC]" : "border-[#E4EBF0] hover:bg-[#F7F9FB]"
                  }`}
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <span className="text-sm font-semibold text-[#102F46]">
                      {row.rank}. {row.branch}
                    </span>
                    <span className="text-xs text-[#5F6F7B]">
                      {row.active} not resolved · {row.overdue} overdue · {row.total} in total
                    </span>
                  </span>
                  <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[#EEF2F5]">
                    <span
                      className={`block h-full rounded-full ${row.rank === 1 ? "bg-[#C8650F]" : "bg-[#159BB4]"}`}
                      style={{ width: `${width}%` }}
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <h2 className="text-lg font-semibold text-[#102F46]">
        {selected.branch}: {shown.length} {measureText[rankBy]}
      </h2>
      <ComplaintsTable
        key={`${selected.branch}-${rankBy}-${period}-${category}-${priority}`}
        complaints={shown}
        actionLabel="Open"
        origin={{ from: "/branch-ranking", label: "Complaints by Branch" }}
        showDelay
      />
    </div>
  );
}
