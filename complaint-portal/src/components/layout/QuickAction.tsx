import { Link } from "react-router-dom";
import { IoArrowForwardOutline } from "react-icons/io5";

import type { QuickActionData } from "../../types/dashboard";

function QuickAction({ actions }: { actions: QuickActionData[] }) {
  return (
    <section aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title" className="mb-3 text-base font-semibold text-[#102F46]">
        Quick actions
      </h2>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map(({ id, label, description, to, icon: Icon }) => (
          <Link
            key={id}
            to={to}
            className="group flex items-center gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm transition hover:border-[#159BB4] hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/20"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DDF3F7] text-[#087E9A]">
              <Icon size={22} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-[#102F46]">{label}</span>
              <span className="block truncate text-xs text-[#6F7F8A]">{description}</span>
            </span>
            <IoArrowForwardOutline
              size={16}
              className="shrink-0 text-[#8A9BA6] transition group-hover:translate-x-0.5 group-hover:text-[#087E9A]"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}

export default QuickAction;