import { IoRemoveOutline, IoTrendingDownOutline, IoTrendingUpOutline } from "react-icons/io5";

interface TrendNoteProps {
  change: number;
  changeLabel: string;
  positiveIsGood: boolean;
}

// "+12% vs previous 30 days", in green when that is good news and red when it is not
function TrendNote({ change, changeLabel, positiveIsGood }: TrendNoteProps) {
  if (change === 0) {
    return (
      <p className="flex items-center gap-1 text-xs text-[#5F6F7B]">
        <IoRemoveOutline size={14} aria-hidden="true" />
        No change {changeLabel}
      </p>
    );
  }

  const rising = change > 0;
  const Trend = rising ? IoTrendingUpOutline : IoTrendingDownOutline;

  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#5F6F7B]">
      <span
        className={`inline-flex items-center gap-1 font-bold ${
          rising === positiveIsGood ? "text-[#17724A]" : "text-[#C0392B]"
        }`}
      >
        <Trend size={14} aria-hidden="true" />
        {rising ? "+" : "−"}
        {Math.abs(change)}%
      </span>
      {changeLabel}
    </p>
  );
}

export default TrendNote;
