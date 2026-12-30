import { useState } from "react";
import { Link } from "react-router-dom";

import { headRow, textLink } from "../../components/common/styles";
import PageBanner from "../../components/layout/PageBanner";
import { isPastTarget, useSlaTargets } from "../../data/slaStore";
import { useVisibleComplaints } from "../../hooks/useVisibleComplaints";
import { getResolvedAt, priorities } from "../../utils/reportStats";

import bannerImage from "../../assets/slide45.jfif";

export default function SlaPerformance() {
  const complaints = useVisibleComplaints();
  const targets = useSlaTargets();
  const [now] = useState(() => Date.now());

  const rows = priorities.map((priority) => {
    const list = complaints.filter((c) => c.priority === priority);
    const resolved = list.filter((c) => c.status === "Resolved");
    const onTime = resolved.filter((c) => {
      const at = getResolvedAt(c);
      return at !== undefined && at - new Date(c.receivedAt).getTime() <= targets[priority] * 3_600_000;
    }).length;
    return {
      priority,
      resolved: resolved.length,
      onTime,
      active: list.length - resolved.length,
      overdue: list.filter((c) => isPastTarget(c, targets, now)).length,
    };
  });

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner title="SLA Performance" subtitle="Whether complaints are resolved within their target" image={bannerImage} />
      <section className="overflow-x-auto rounded-2xl border border-[#E4EBF0] bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className={headRow}>
              {["Priority", "Target", "Resolved", "Resolved on time", "Active", "Active and overdue"].map((name) => (
                <th key={name} scope="col" className="px-5 py-3">{name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2F5] text-[#4F6270]">
            {rows.map((row) => (
              <tr key={row.priority}>
                <td className="px-5 py-4 font-semibold text-[#102F46]">{row.priority}</td>
                <td className="px-5 py-4">{targets[row.priority]} hours</td>
                <td className="px-5 py-4">{row.resolved}</td>
                <td className="px-5 py-4">
                  {row.resolved === 0 ? "None resolved yet" : `${row.onTime} (${Math.round((row.onTime / row.resolved) * 100)}%)`}
                </td>
                <td className="px-5 py-4">{row.active}</td>
                <td className={`px-5 py-4 ${row.overdue > 0 ? "font-semibold text-[#9B2C20]" : ""}`}>{row.overdue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <Link to="/overdue-complaints" className={`text-sm ${textLink}`}>View overdue complaints</Link>
    </div>
  );
}
