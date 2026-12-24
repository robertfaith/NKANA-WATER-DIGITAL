import { useState } from "react";

import type { ComplaintsPoint, RangeKey } from "../../types/dashboard";

const ranges: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "90d", label: "Last 90 Days" },
];

function ComplaintsChart({ series }: { series: Record<RangeKey, ComplaintsPoint[]> }) {
  const [range, setRange] = useState<RangeKey>("7d");
  const points = series[range];
  const max = Math.max(1, ...points.flatMap((point) => [point.received, point.resolved]));
  const chartWidth = 640;
  const chartHeight = 220;
  const left = 36;
  const top = 12;
  const plotHeight = 180;
  const step = points.length > 1 ? (chartWidth - left - 12) / (points.length - 1) : 0;

  const line = (key: "received" | "resolved") =>
    points
      .map((point, index) => {
        const x = left + index * step;
        const y = top + plotHeight - (point[key] / max) * plotHeight;
        return `${x},${y}`;
      })
      .join(" ");

  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-[#102F46]">Complaints overview</h2>
        <div role="group" aria-label="Date range" className="inline-flex rounded-lg bg-[#F1F5F8] p-1">
          {ranges.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={range === key}
              onClick={() => setRange(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                range === key ? "bg-white text-[#082B46] shadow-sm" : "text-[#5F6F7B]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 h-72 w-full">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="h-full w-full" role="img" aria-label="Complaints received and resolved">
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const y = top + plotHeight * fraction;
            return <line key={fraction} x1={left} x2={chartWidth - 12} y1={y} y2={y} stroke="#E9EFF3" />;
          })}
          <polyline points={line("received")} fill="none" stroke="#082B46" strokeWidth="3" />
          <polyline points={line("resolved")} fill="none" stroke="#159BB4" strokeWidth="3" />
          {points.map((point, index) => (
            <text key={point.label} x={left + index * step} y={chartHeight - 8} textAnchor="middle" fontSize="11" fill="#6F7F8A">
              {point.label}
            </text>
          ))}
        </svg>
      </div>
      <div className="flex justify-end gap-5 text-xs text-[#5F6F7B]">
        <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#082B46]" />Received</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-[#159BB4]" />Resolved</span>
      </div>
    </section>
  );
}

export default ComplaintsChart;
