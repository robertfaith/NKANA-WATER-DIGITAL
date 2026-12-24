import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const colors: Record<string, string> = {
  Critical: "#C0392B",
  High: "#E07B24",
  Medium: "#8B6BD6",
  Low: "#C5D3DC",
};

function PriorityChart({ data }: { data: { name: string; count: number }[] }) {
  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-[#102F46]">By priority</h2>

      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="#E9EFF3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#6F7F8A" }} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={64} tick={{ fontSize: 12, fill: "#4F6270" }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "#F1F5F8" }} contentStyle={{ borderRadius: 12, border: "1px solid #E4EBF0", fontSize: 12 }} />
            <Bar dataKey="count" name="Complaints" radius={[0, 6, 6, 0]} barSize={22}>
              {data.map((item) => (
                <Cell key={item.name} fill={colors[item.name] ?? "#159BB4"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default PriorityChart;
