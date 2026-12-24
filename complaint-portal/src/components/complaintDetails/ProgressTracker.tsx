import { IoCheckmarkOutline } from "react-icons/io5";

import type { Complaint } from "../../types/complaints";
import { getProgress, getStepState, progressSteps } from "../../utils/complaintHelpers";
import { formatDateTime } from "../../utils/formatDateTime";

function ProgressTracker({ complaint }: { complaint: Complaint }) {
  const done = getStepState(complaint);
  const progress = getProgress(complaint);
  const currentIndex = done.findIndex((reached) => !reached);

  // Newest first
  const history = [...complaint.history].reverse();

  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold text-[#102F46]">Progress</h2>
        <span className="text-sm font-semibold text-[#087E9A]">{progress}% complete</span>
      </div>

      <div
        role="progressbar"
        aria-label="Complaint progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-3 h-2 overflow-hidden rounded-full bg-[#EEF2F5]"
      >
        <div
          className={`h-full rounded-full transition-all ${
            progress === 100 ? "bg-[#1E8E5A]" : "bg-[#159BB4]"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Stepper */}
      <ol className="mt-8 flex items-start">
        {progressSteps.map((label, index) => {
          const reached = done[index];
          const current = index === currentIndex;

          return (
            <li key={label} className="relative flex flex-1 flex-col items-center text-center">
              {index > 0 && (
                <span
                  className={`absolute left-[-50%] right-[50%] top-[15px] h-0.5 ${
                    reached ? "bg-[#159BB4]" : "bg-[#E4EBF0]"
                  }`}
                  aria-hidden="true"
                />
              )}

              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold ${
                  reached
                    ? "border-[#159BB4] bg-[#159BB4] text-white"
                    : current
                    ? "border-[#159BB4] bg-white text-[#159BB4]"
                    : "border-[#E4EBF0] bg-white text-[#9AA9B3]"
                }`}
              >
                {reached ? <IoCheckmarkOutline size={16} aria-hidden="true" /> : index + 1}
              </span>

              <span
                className={`mt-2 text-xs font-medium ${
                  reached || current ? "text-[#102F46]" : "text-[#6F7F8A]"
                }`}
              >
                {label}
                <span className="sr-only">{reached ? " (completed)" : current ? " (next)" : " (not yet)"}</span>
              </span>
            </li>
          );
        })}
      </ol>

      {complaint.status === "Escalated" && (
        <p className="mt-6 rounded-lg bg-[#FDECEA] px-4 py-3 text-sm text-[#9B2C20]">
          This complaint has been escalated and needs supervisor attention.
        </p>
      )}

      {/* History */}
      <h3 className="mt-8 text-sm font-semibold text-[#102F46]">Activity history</h3>

      <ol className="mt-4">
        {history.map((entry, index) => (
          <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
            {index < history.length - 1 && (
              <span
                className="absolute left-[5px] top-4 h-full w-px bg-[#E4EBF0]"
                aria-hidden="true"
              />
            )}

            <span
              className={`relative z-10 mt-1.5 h-3 w-3 shrink-0 rounded-full border-2 bg-white ${
                index === 0 ? "border-[#159BB4]" : "border-[#C9D6DE]"
              }`}
              aria-hidden="true"
            />

            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#102F46]">{entry.title}</p>
              {entry.note && (
                <p className="mt-0.5 text-sm leading-6 text-[#4F6270]">{entry.note}</p>
              )}
              <p className="mt-1 text-xs text-[#6F7F8A]">
                {entry.actor} · {formatDateTime(entry.at)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default ProgressTracker;
