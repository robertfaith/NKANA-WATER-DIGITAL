import type { StatAccent, StatCardData } from "../../types/dashboard";
import TrendNote from "./TrendNote";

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

      <div className="mt-3">
        <TrendNote change={change} changeLabel={changeLabel} positiveIsGood={positiveIsGood} />
      </div>
    </div>
  );
}

export default StatCard;