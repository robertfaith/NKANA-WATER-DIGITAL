import type { Complaint } from "../../types/complaints";
import { delayLabels, latestDelay, type DelayState } from "../../utils/delays";

const styles: Record<DelayState, string> = {
  none: "bg-[#EEF2F5] text-[#4F6270]",
  unassigned: "bg-[#FDEBDD] text-[#B4540A]",
  needed: "bg-[#FDECEA] text-[#9B2C20]",
  expired: "bg-[#FDECEA] text-[#9B2C20]",
  rejected: "bg-[#FDECEA] text-[#9B2C20]",
  pending: "bg-[#FCF1DC] text-[#8A5A00]",
  accepted: "bg-[#E4F5EC] text-[#17724A]",
};

/** Whether a late complaint has been explained, with the reason itself underneath. */
function DelayBadge({ complaint, state }: { complaint: Complaint; state: DelayState }) {
  const delay = latestDelay(complaint);

  return (
    <div className="max-w-[240px]">
      <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${styles[state]}`}>
        {delayLabels[state]}
      </span>
      {delay && state !== "none" && (
        <p className="mt-1 text-xs leading-5 text-[#4F6270]" title={delay.explanation}>
          {delay.category}
        </p>
      )}
    </div>
  );
}

export default DelayBadge;
