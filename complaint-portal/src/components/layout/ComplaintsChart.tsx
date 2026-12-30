import { useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { ComplaintsPoint, RangeKey } from "../../types/dashboard";

const ranges: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
];

const lines = [
  { key: "received", label: "Received", color: "#0B3B9C" },
  { key: "resolved", label: "Resolved", color: "#17A6C4" },
] as const;

function ComplaintsChart({ series }: { series: Record<RangeKey, ComplaintsPoint[]> }) {
  const [range, setRange] = useState<RangeKey>("7d");

  return (
    <section className="flex h-full flex-col rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#102F46]">Complaints received and resolved</h2>
          <p className="mt-1 flex gap-4 text-sm text-[#5F6F7B]">
            {lines.map(({ key, label, color }) => (
              <span key={key} className="flex items-center gap-1.5">
                <i className="h-1 w-4 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
                {label}
              </span>
            ))}
          </p>
        </div>
        <div role="group" aria-label="Date range" className="inline-flex rounded-full bg-[#EDF4FA] p-1">
          {ranges.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={range === key}
              onClick={() => setRange(key)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4] ${
                range === key ? "bg-[#0B3B9C] text-white" : "text-[#4F6270] hover:text-[#102F46]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 min-h-72 w-full flex-1">
        <ResponsiveContainer width="100%" height="100%" minHeight={288}>
          <AreaChart data={series[range]} margin={{ top: 8, right: 16, bottom: 0, left: -22 }}>
            <defs>
              {lines.map(({ key, color }) => (
                <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="#E6EDF2" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#5F6F7B" }} tickMargin={10} minTickGap={16} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#5F6F7B" }} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4EBF0", fontSize: 13 }} />
            {lines.map(({ key, label, color }) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                name={label}
                stroke={color}
                strokeWidth={2.5}
                fill={`url(#fill-${key})`}
                activeDot={{ r: 5 }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default ComplaintsChart;
