import type { IconType } from "react-icons";
import {
  IoCheckmarkCircleOutline,
  IoDocumentTextOutline,
  IoPersonAddOutline,
  IoWarningOutline,
} from "react-icons/io5";

import type { ActivityItem, ActivityType } from "../../types/dashboard";

const icons: Record<ActivityType, { Icon: IconType; style: string }> = {
  resolved: { Icon: IoCheckmarkCircleOutline, style: "bg-[#E4F5EC] text-[#1E8E5A]" },
  assigned: { Icon: IoPersonAddOutline, style: "bg-[#DDF3F7] text-[#087E9A]" },
  report: { Icon: IoDocumentTextOutline, style: "bg-[#E3EDF5] text-[#082B46]" },
  escalated: { Icon: IoWarningOutline, style: "bg-[#FDECEA] text-[#C0392B]" },
};

function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <section className="rounded-2xl border border-[#E4EBF0] bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-[#102F46]">Recent activity</h2>

      {items.length === 0 && (
        <p className="py-12 text-center text-sm text-[#6F7F8A]">
          No activity matches the selected filters.
        </p>
      )}

      <ul className="mt-4 space-y-5">
        {items.map(({ id, type, message, time }) => {
          const { Icon, style } = icons[type];

          return (
            <li key={id} className="flex items-start gap-3">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style}`}
              >
                <Icon size={18} aria-hidden="true" />
              </span>

              <div className="min-w-0">
                <p className="text-sm leading-5 text-[#263F51]">{message}</p>
                <p className="mt-1 text-xs text-[#6F7F8A]">{time}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default ActivityFeed;
