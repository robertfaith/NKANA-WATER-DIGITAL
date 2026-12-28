/* eslint-disable react-refresh/only-export-components */
import { Link } from "react-router-dom";
import type { IconType } from "react-icons";
import {
  IoCheckmarkCircleOutline,
  IoCloseOutline,
  IoPersonAddOutline,
  IoPersonRemoveOutline,
  IoTimeOutline,
  IoWarningOutline,
} from "react-icons/io5";

import type { AppNotification, NotificationType } from "../../../types/notifications";
import { formatRelativeTime } from "../../../utils/formatRelativeTime";

export const typeLabels: Record<NotificationType, string> = {
  assigned: "Assignments",
  escalated: "Escalations",
  resolved: "Resolved",
  unassigned: "Needs assigning",
  overdue: "Overdue",
};

const typeStyles: Record<NotificationType, { icon: IconType; style: string }> = {
  assigned: { icon: IoPersonAddOutline, style: "bg-[#E4EEFB] text-[#1F5FA8]" },
  escalated: { icon: IoWarningOutline, style: "bg-[#FDECEA] text-[#C0392B]" },
  resolved: { icon: IoCheckmarkCircleOutline, style: "bg-[#E4F5EC] text-[#1E8E5A]" },
  unassigned: { icon: IoPersonRemoveOutline, style: "bg-[#FDEBDD] text-[#C8650F]" },
  overdue: { icon: IoTimeOutline, style: "bg-[#EFE9FB] text-[#6B4BC2]" },
};

interface NotificationItemProps {
  notification: AppNotification;
  now: number;
  onToggleRead: (id: string, read: boolean) => void;
  onDismiss: (id: string) => void;
}

function NotificationItem({ notification, now, onToggleRead, onDismiss }: NotificationItemProps) {
  const { icon: Icon, style } = typeStyles[notification.type];
  const unread = !notification.read;

  return (
    <li
      className={`flex gap-4 px-5 py-4 ${unread ? "bg-[#F0FAFC]" : "bg-white"}`}
    >
      <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${style}`}>
        <Icon size={20} aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className={`text-sm text-[#102F46] ${unread ? "font-bold" : "font-semibold"}`}>
            {unread && (
              <>
                <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#159BB4]" aria-hidden="true" />
                <span className="sr-only">Unread: </span>
              </>
            )}
            {notification.title}
          </p>

          <time
            dateTime={notification.at}
            className="shrink-0 text-xs text-[#6F7F8A]"
          >
            {formatRelativeTime(notification.at, now)}
          </time>
        </div>

        <p className="mt-1 text-sm leading-6 text-[#4F6270]">{notification.message}</p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {notification.link && (
            <Link
              to={notification.link}
              onClick={() => onToggleRead(notification.id, true)}
              className="rounded text-sm font-semibold text-[#087E9A] hover:text-[#066780] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
            >
              View complaint
            </Link>
          )}

          <button
            type="button"
            onClick={() => onToggleRead(notification.id, unread)}
            className="rounded text-sm text-[#5F6F7B] hover:text-[#102F46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
          >
            {unread ? "Mark as read" : "Mark as unread"}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(notification.id)}
        aria-label={`Dismiss notification: ${notification.title}`}
        className="h-fit rounded-lg p-1.5 text-[#8A9BA6] hover:bg-[#F1F5F8] hover:text-[#C0392B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
      >
        <IoCloseOutline size={18} />
      </button>
    </li>
  );
}

export default NotificationItem;
