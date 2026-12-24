import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface DepartmentLoadChartProps {
  data: { name: string; active: number; resolved: number }[];
}

function DepartmentLoadChart({ data }: DepartmentLoadChartProps) {
  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-[#102F46]">By department</h2>

      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#E9EFF3" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6F7F8A" }} tickLine={false} axisLine={false} interval={0} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#6F7F8A" }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "#F1F5F8" }} contentStyle={{ borderRadius: 12, border: "1px solid #E4EBF0", fontSize: 12 }} />
            <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} />
            <Bar dataKey="active" name="Active" stackId="a" fill="#159BB4" />
            <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#1E8E5A" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-2 text-xs text-[#6F7F8A]">
        A complaint counts toward the department of the person it is assigned to.
      </p>
    </section>
  );
}

export default DepartmentLoadChart;
