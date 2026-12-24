import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import type { CategoryShare } from "../../types/complaints";

function ComplaintsByCategory({ data }: { data: CategoryShare[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-semibold text-[#102F46]">
        Complaints by Category
      </h2>

      <div className="mt-4 grid items-center gap-8 lg:grid-cols-[minmax(0,320px)_1fr]">
        <div className="relative mx-auto h-60 w-full max-w-[280px]">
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
            <span className="text-3xl font-bold text-[#102F46]">
              {total.toLocaleString("en-GB")}
            </span>
            <span className="text-xs text-[#6F7F8A]">Total complaints</span>
          </div>
        </div>

        <ul className="space-y-4">
          {data.map((item) => {
            const percent = (item.value / total) * 100;

            return (
              <li key={item.name}>
                <div className="flex items-center justify-between gap-4 text-sm">
                  <span className="flex items-center gap-2 font-medium text-[#263F51]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    {item.name}
                  </span>
                  <span className="text-[#5F6F7B]">
                    <span className="font-semibold text-[#102F46]">
                      {item.value.toLocaleString("en-GB")}
                    </span>
                    <span className="ml-2 text-xs">{percent.toFixed(1)}%</span>
                  </span>
                </div>

                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EEF2F5]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${percent}%`, backgroundColor: item.color }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default ComplaintsByCategory;
