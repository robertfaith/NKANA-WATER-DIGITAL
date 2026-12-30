import type { ComplaintAccent, ComplaintStatData } from "../../types/complaints";
import TrendNote from "../layout/TrendNote";

const accents: Record<ComplaintAccent, { bg: string; text: string; stroke: string }> = {
  blue: { bg: "bg-[#E4EEFB]", text: "text-[#1F5FA8]", stroke: "#1F5FA8" },
  green: { bg: "bg-[#E4F5EC]", text: "text-[#1E8E5A]", stroke: "#1E8E5A" },
  orange: { bg: "bg-[#FDEBDD]", text: "text-[#C8650F]", stroke: "#C8650F" },
  purple: { bg: "bg-[#EFE9FB]", text: "text-[#6B4BC2]", stroke: "#6B4BC2" },
};

function Sparkline({ values, stroke }: { values: number[]; stroke: string }) {
  const width = 96;
  const height = 32;
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;

  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - 3 - ((value - min) / range) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-24 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function StatCard({
  label,
  value,
  change,
  changeLabel,
  positiveIsGood,
  icon: Icon,
  accent,
  trend,
}: ComplaintStatData) {
  const style = accents[accent];

  return (
    <div className="relative p-5 shadow-[0_0_0_0.5px_#E1EBF2] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#5F6F7B]">{label}</p>
          <p className="font-display mt-1 text-[40px] font-extrabold leading-none tracking-tight text-[#102F46]">
            {value}
          </p>
        </div>

        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${style.bg} ${style.text}`}
        >
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <TrendNote change={change} changeLabel={changeLabel} positiveIsGood={positiveIsGood} />

        <Sparkline values={trend} stroke={style.stroke} />
      </div>
    </div>
  );
}

function ComplaintStats({ stats }: { stats: ComplaintStatData[] }) {
  return (
    <section
      aria-label="Complaint statistics"
      className="grid gap-px overflow-hidden rounded-2xl bg-white sm:grid-cols-2 xl:grid-cols-4"
    >
      {stats.map((stat) => (
        <StatCard key={stat.id} {...stat} />
      ))}
    </section>
  );
}

export default ComplaintStats;
