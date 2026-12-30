import { stages, type Application, type Status } from "../lib/applications";

export type Filter = Status | "Finished" | "All open";

/** The way an application travels, drawn as a pipe. Each joint shows how many are there, and filters the list. */
export default function Pipeline({ applications, chosen, onChoose }: { applications: Application[]; chosen: Filter; onChoose: (next: Filter) => void }) {
  return (
    <div role="group" aria-label="Show one step" className="panel px-1 py-5 sm:px-3">
      <ol className="flex">
        {stages.map((stage, index) => {
          const count = applications.filter((a) => a.status === stage).length;
          const active = chosen === stage;
          return (
            <li key={stage} className="relative flex-1">
              {/* The pipe between this joint and the next one */}
              {index < stages.length - 1 && <span aria-hidden="true" className="absolute top-[17px] left-1/2 sm:top-[22px] h-3 w-full bg-gradient-to-b from-[#bcdcea] via-[#e4f3f9] to-[#a9cfe0]" />}
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onChoose(active ? "All open" : stage)}
                className="group relative mx-auto flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl pb-1 focus-visible:outline-2 focus-visible:outline-stream"
              >
                <span
                  className={`font-display grid h-11 w-11 sm:h-14 sm:w-14 place-items-center rounded-full border-4 text-xl font-extrabold tabular-nums transition ${
                    active ? "border-royal bg-royal text-white" : count > 0 ? "border-stream bg-white text-ink group-hover:bg-[#e9f7fb]" : "border-[#cfdee7] bg-white text-[#7f8e99]"
                  }`}
                >
                  {count}
                </span>
                <span className={`px-0.5 text-center text-xs sm:text-sm ${active ? "font-bold text-royal" : "font-semibold text-dim"}`}>{stage}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
