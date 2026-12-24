import { IoCheckmarkDoneOutline } from "react-icons/io5";

import type { NotificationType } from "../../../types/notifications";
import { typeLabels } from "./NotificationItem";

export type ReadFilter = "all" | "unread";
export type TypeFilter = "all" | NotificationType;

interface NotificationsToolbarProps {
  readFilter: ReadFilter;
  onReadFilterChange: (value: ReadFilter) => void;
  totalCount: number;
  unreadCount: number;
  typeFilter: TypeFilter;
  onTypeFilterChange: (value: TypeFilter) => void;
  onMarkAllRead: () => void;
}

function NotificationsToolbar({
  readFilter,
  onReadFilterChange,
  totalCount,
  unreadCount,
  typeFilter,
  onTypeFilterChange,
  onMarkAllRead,
}: NotificationsToolbarProps) {
  const tabs: { key: ReadFilter; label: string; count: number }[] = [
    { key: "all", label: "All", count: totalCount },
    { key: "unread", label: "Unread", count: unreadCount },
  ];

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[#E4EBF0] bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <div role="group" aria-label="Filter notifications" className="flex gap-2">
        {tabs.map(({ key, label, count }) => {
          const active = readFilter === key;

          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onReadFilterChange(key)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 ${
                active
                  ? "bg-[#159BB4] text-white shadow-sm"
                  : "bg-[#F1F5F8] text-[#4F6270] hover:bg-[#E6EDF2] hover:text-[#082B46]"
              }`}
            >
              {label}
              <span className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-white/25 text-white" : "bg-white text-[#5F6F7B]"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div>
          <label htmlFor="notification-type" className="sr-only">
            Notification type
          </label>
          <select
            id="notification-type"
            value={typeFilter}
            onChange={(event) => onTypeFilterChange(event.target.value as TypeFilter)}
            className="h-10 rounded-lg border border-[#C9D6DE] bg-white px-3 text-sm font-medium text-[#263F51] outline-none transition focus:border-[#159BB4] focus:ring-4 focus:ring-[#159BB4]/15"
          >
            <option value="all">All types</option>
            {(Object.keys(typeLabels) as NotificationType[]).map((key) => (
              <option key={key} value={key}>
                {typeLabels[key]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onMarkAllRead}
          disabled={unreadCount === 0}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#C9D6DE] bg-white px-4 text-sm font-semibold text-[#087E9A] transition hover:bg-[#F0FAFC] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <IoCheckmarkDoneOutline size={18} aria-hidden="true" />
          Mark all as read
        </button>
      </div>
    </div>
  );
}

export default NotificationsToolbar;
