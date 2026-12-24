import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { TrendPoint } from "../../utils/reportStats";

function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-[#102F46]">Complaints over time</h2>

      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#E9EFF3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#6F7F8A" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "#6F7F8A" }} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4EBF0", fontSize: 12 }} />
            <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 12, paddingBottom: 12 }} />
            <Line type="monotone" dataKey="received" name="Received" stroke="#082B46" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#159BB4" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default TrendChart;
