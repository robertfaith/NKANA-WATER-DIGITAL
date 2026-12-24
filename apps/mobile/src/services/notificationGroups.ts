import { AppNotification } from "./notifications.types";
import { DateGroup, dateGroup } from "./formatRelativeTime";

export interface NotificationGroup {
  label: DateGroup;
  items: AppNotification[];
}

const ORDER: DateGroup[] = ["Today", "Yesterday", "Last 7 days", "Earlier"];

/** Newest first, grouped by day. Empty groups are left out. */
export function groupNotifications(items: AppNotification[], now: Date = new Date()): NotificationGroup[] {
  const sorted = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ORDER.map((label) => ({
    label,
    items: sorted.filter((n) => dateGroup(n.createdAt, now) === label),
  })).filter((g) => g.items.length > 0);
}
