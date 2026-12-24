import { useMemo, useState } from "react";

import PageBanner from "../../components/layout/PageBanner";
import NotificationItem from "../../components/notifications/NotificationItem";
import NotificationsToolbar, {
  type ReadFilter,
  type TypeFilter,
} from "../../components/notifications/NotificationsToolbar";

import {
  dismissNotification,
  markAllNotificationsRead,
  setNotificationRead,
  useNotifications,
} from "../../data/notificationsStore";
import type { AppNotification } from "../../types/notifications";

import bannerImage from "../../assets/slide45.jfif";

type GroupLabel = "Today" | "Yesterday" | "Earlier";
const groupOrder: GroupLabel[] = ["Today", "Yesterday", "Earlier"];

function groupLabel(iso: string, now: Date): GroupLabel {
  const date = new Date(iso);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  if (date.getTime() >= startOfToday) return "Today";
  if (date.getTime() >= startOfToday - 86_400_000) return "Yesterday";
  return "Earlier";
}

function Notifications() {
  const notifications = useNotifications();

  const [readFilter, setReadFilter] = useState<ReadFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [announcement, setAnnouncement] = useState("");

  const now = new Date();
  const unreadCount = notifications.filter((item) => !item.read).length;

  const groups = useMemo(() => {
    const current = new Date();

    const visible = notifications
      .filter((item) => (readFilter === "unread" ? !item.read : true))
      .filter((item) => (typeFilter === "all" ? true : item.type === typeFilter))
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

    return groupOrder
      .map((label) => ({
        label,
        items: visible.filter((item) => groupLabel(item.at, current) === label),
      }))
      .filter((group) => group.items.length > 0);
  }, [notifications, readFilter, typeFilter]);

  const handleToggleRead = (id: string, read: boolean) => setNotificationRead(id, read);

  const handleMarkAll = () => {
    markAllNotificationsRead();
    setAnnouncement("All notifications marked as read.");
  };

  const handleDismiss = (id: string) => {
    dismissNotification(id);
    setAnnouncement("Notification dismissed.");
  };

  const emptyMessage =
    notifications.length === 0
      ? { title: "You're all caught up", text: "New activity on complaints will show up here." }
      : readFilter === "unread" && typeFilter === "all"
      ? { title: "No unread notifications", text: "You've read everything." }
      : { title: "Nothing to show", text: "Try a different filter." };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageBanner
        title="Notifications"
        subtitle="Stay up to date with assignments, escalations and resolved complaints"
        image={bannerImage}
      />

      <div className="space-y-4">
        <NotificationsToolbar
          readFilter={readFilter}
          onReadFilterChange={setReadFilter}
          totalCount={notifications.length}
          unreadCount={unreadCount}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          onMarkAllRead={handleMarkAll}
        />

        <div role="status" aria-live="polite" className="sr-only">
          {announcement}
        </div>

        {groups.length === 0 ? (
          <section className="rounded-2xl border border-[#E4EBF0] bg-white p-12 text-center shadow-sm">
            <h2 className="text-base font-semibold text-[#102F46]">{emptyMessage.title}</h2>
            <p className="mt-2 text-sm text-[#5F6F7B]">{emptyMessage.text}</p>
          </section>
        ) : (
          groups.map((group) => (
            <section
              key={group.label}
              aria-labelledby={`group-${group.label}`}
              className="overflow-hidden rounded-2xl border border-[#E4EBF0] bg-white shadow-sm"
            >
              <h2
                id={`group-${group.label}`}
                className="border-b border-[#E4EBF0] bg-[#F7F9FB] px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[#5F6F7B]"
              >
                {group.label}
              </h2>

              <ul className="divide-y divide-[#EEF2F5]">
                {group.items.map((item: AppNotification) => (
                  <NotificationItem
                    key={item.id}
                    notification={item}
                    now={now.getTime()}
                    onToggleRead={handleToggleRead}
                    onDismiss={handleDismiss}
                  />
                ))}
              </ul>
            </section>
          ))
        )}

        <p className="text-xs text-[#6F7F8A]">
          Notifications are sample data kept in memory for now and reset when the page is refreshed.
        </p>
      </div>
    </div>
  );
}

export default Notifications;
