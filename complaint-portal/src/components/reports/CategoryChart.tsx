import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const colors: Record<string, string> = {
  "Water Supply": "#082B46",
  Leakage: "#159BB4",
  Billing: "#8ED8E9",
  "Meter Issues": "#F2A33A",
  Other: "#C5D3DC",
};

function CategoryChart({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-[#102F46]">By category</h2>

      {total === 0 ? (
        <p className="py-16 text-center text-sm text-[#6F7F8A]">No complaints in this period.</p>
      ) : (
        <>
          <div className="relative mx-auto mt-4 h-48 w-full max-w-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="92%" paddingAngle={2} stroke="none">
                  {data.map((item) => (
                    <Cell key={item.name} fill={colors[item.name] ?? "#C5D3DC"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E4EBF0", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-[#102F46]">{total}</span>
              <span className="text-xs text-[#6F7F8A]">Total</span>
            </div>
          </div>

          <ul className="mt-4 space-y-2.5">
            {data.map((item) => (
              <li key={item.name} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-[#4F6270]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[item.name] ?? "#C5D3DC" }} aria-hidden="true" />
                  {item.name}
                </span>
                <span className="font-semibold text-[#102F46]">
                  {item.value}
                  <span className="ml-2 text-xs font-normal text-[#6F7F8A]">
                    {Math.round((item.value / total) * 100)}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default CategoryChart;
