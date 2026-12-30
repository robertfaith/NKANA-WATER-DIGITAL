import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import type { QuickActionData } from "../../types/dashboard";
import Waves from "../common/Waves";

interface WelcomeBannerProps {
  name: string;
  total: number;
  resolved: number;
  escalated: number;
  actions: QuickActionData[];
}

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
};

const count = (value: number) => `${value} ${value === 1 ? "complaint" : "complaints"}`;

function summary(total: number, resolved: number, escalated: number) {
  if (total === 0) return "No complaints match the filters you chose.";
  const open = total - resolved;
  if (open === 0) return `All ${count(total)} resolved.`;
  const start = `${count(open)} still to resolve`;
  return escalated > 0 ? `${start}. ${escalated} of them ${escalated === 1 ? "is" : "are"} escalated.` : `${start}.`;
}

// The reservoir fills up as complaints are resolved
function Reservoir({ total, resolved }: { total: number; resolved: number }) {
  const percent = total === 0 ? 0 : Math.round((resolved / total) * 100);

  return (
    <div
      role="img"
      aria-label={`${percent}% of complaints resolved, ${resolved} of ${total}`}
      className="reservoir h-44 w-44 shrink-0 sm:h-52 sm:w-52"
    >
      <div className="reservoir-water" style={{ "--level": percent || -10 } as CSSProperties}>
        <svg className="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" style={{ animationDuration: "7s" }}>
          <path d="M0 32 Q90 -12 180 32 T360 32 T540 32 T720 32 T900 32 T1080 32 T1260 32 T1440 32 V60 H0Z" fill="#0c7f9f" />
        </svg>
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-5xl font-extrabold leading-none tracking-tight sm:text-6xl">{percent}%</span>
        <span className="mt-2 text-sm font-semibold">resolved</span>
        <span className="mt-0.5 text-sm font-medium">{resolved} of {total}</span>
      </div>
    </div>
  );
}

function WelcomeBanner({ name, total, resolved, escalated, actions }: WelcomeBannerProps) {
  return (
    <section className="water relative overflow-hidden rounded-[20px] text-white">
      <Waves height={70} />

      <div className="relative flex flex-col items-start gap-8 px-6 pb-12 pt-8 sm:px-10 sm:pb-12 sm:pt-10 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-[44px]">
            {greeting()}, {name.split(" ")[0]}
          </h1>
          <p className="mt-3 max-w-md text-base text-white/90 sm:text-lg">{summary(total, resolved, escalated)}</p>

          <nav aria-label="Quick actions" className="mt-7 flex flex-wrap gap-2.5">
            {actions.map(({ id, label, description, to, icon: Icon }, index) => (
              <Link
                key={id}
                to={to}
                title={description}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40 ${
                  index === 0
                    ? "bg-white text-[#0B3B9C] hover:bg-[#DDF3F7]"
                    : "bg-[#071F52]/45 text-white ring-1 ring-inset ring-white/30 hover:bg-[#071F52]/70"
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="self-center md:mr-6">
          <Reservoir total={total} resolved={resolved} />
        </div>
      </div>
    </section>
  );
}

export default WelcomeBanner;
