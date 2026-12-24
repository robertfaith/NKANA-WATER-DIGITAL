import { IoTrendingDownOutline, IoTrendingUpOutline } from "react-icons/io5";

import type { StatAccent, StatCardData } from "../../types/dashboard";

const accents: Record<StatAccent, { bg: string; text: string }> = {
  navy: { bg: "bg-[#E3EDF5]", text: "text-[#082B46]" },
  green: { bg: "bg-[#E4F5EC]", text: "text-[#1E8E5A]" },
  amber: { bg: "bg-[#FCF1DC]", text: "text-[#B7791F]" },
  turquoise: { bg: "bg-[#DDF3F7]", text: "text-[#087E9A]" },
};

function StatCard({
  label,
  value,
  change,
  changeLabel,
  positiveIsGood,
  icon: Icon,
  accent,
}: StatCardData) {
  const style = accents[accent];
  const rising = change >= 0;
  const good = rising === positiveIsGood;
  const Trend = rising ? IoTrendingUpOutline : IoTrendingDownOutline;

  return (
    <div className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#5F6F7B]">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#102F46]">
            {value}
          </p>
        </div>

        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${style.bg} ${style.text}`}
        >
          <Icon size={24} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-[#6F7F8A]">
        <span
          className={`inline-flex items-center gap-1 font-semibold ${
            good ? "text-[#1E8E5A]" : "text-[#C0392B]"
          }`}
        >
          <Trend size={14} aria-hidden="true" />
          {rising ? "+" : "−"}
          {Math.abs(change)}%
        </span>
        {changeLabel}
      </p>
    </div>
  );
}

export default StatCard;