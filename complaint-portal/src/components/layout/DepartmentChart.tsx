import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { DepartmentShare } from "../../types/dashboard";

function DepartmentChart({ data }: { data: DepartmentShare[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return (
      <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-[#102F46]">Complaints by department</h2>
        <p className="py-16 text-center text-sm text-[#6F7F8A]">
          No complaints match the selected filters.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-[#102F46]">
        Complaints by department
      </h2>

      <div className="relative mx-auto mt-4 h-52 w-full max-w-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="92%"
              paddingAngle={2}
              stroke="none"
            >
              {data.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #E4EBF0",
                fontSize: 12,
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-[#102F46]">
            {total.toLocaleString("en-GB")}
          </span>
          <span className="text-xs text-[#6F7F8A]">Total</span>
        </div>
      </div>

      <ul className="mt-5 space-y-3">
        {data.map((item) => (
          <li key={item.name} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-[#4F6270]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.name}
            </span>
            <span className="font-semibold text-[#102F46]">
              {Math.round((item.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default DepartmentChart;
