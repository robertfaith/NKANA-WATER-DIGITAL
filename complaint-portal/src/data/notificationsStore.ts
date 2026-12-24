// Temporary in-memory notifications. Changes are lost on refresh.
// Replace with API calls (and real-time updates) once the backend exists.
import { useSyncExternalStore } from "react";

import type { AppNotification } from "../types/notifications";

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const HOUR = 60;
const DAY = 24 * HOUR;

let state: AppNotification[] = [
  {
    id: "n1",
    type: "escalated",
    title: "Complaint escalated",
    message: "NWC-2026-0412 was escalated and needs supervisor attention.",
    at: ago(20),
    read: false,
    link: "/complaints/412",
  },
  {
    id: "n2",
    type: "assigned",
    title: "New assignment",
    message: "NWC-2026-0408 was assigned to you by Customer Care.",
    at: ago(65),
    read: false,
    link: "/complaints/408",
  },
  {
    id: "n3",
    type: "unassigned",
    title: "Needs assigning",
    message: "NWC-2026-0410 has not been assigned to anyone yet.",
    at: ago(3 * HOUR),
    read: false,
    link: "/complaints/410",
  },
  {
    id: "n4",
    type: "resolved",
    title: "Complaint resolved",
    message: "NWC-2026-0409 was marked as resolved.",
    at: ago(5 * HOUR),
    read: true,
    link: "/complaints/409",
  },
  {
    id: "n5",
    type: "overdue",
    title: "Escalation overdue",
    message: "NWC-2026-0397 has been escalated for more than 48 hours.",
    at: ago(DAY + 2 * HOUR),
    read: true,
    link: "/complaints/397",
  },
  {
    id: "n6",
    type: "assigned",
    title: "New assignment",
    message: "NWC-2026-0406 was assigned to you by Customer Care.",
    at: ago(DAY + 6 * HOUR),
    read: true,
    link: "/complaints/406",
  },
  {
    id: "n7",
    type: "escalated",
    title: "Complaint escalated",
    message: "NWC-2026-0407 was escalated and needs supervisor attention.",
    at: ago(3 * DAY),
    read: true,
    link: "/complaints/407",
  },
  {
    id: "n8",
    type: "unassigned",
    title: "Needs assigning",
    message: "NWC-2026-0405 has not been assigned to anyone yet.",
    at: ago(4 * DAY),
    read: true,
    link: "/complaints/405",
  },
  {
    id: "n9",
    type: "resolved",
    title: "Complaint resolved",
    message: "NWC-2026-0403 was marked as resolved.",
    at: ago(6 * DAY),
    read: true,
    link: "/complaints/403",
  },
  {
    id: "n10",
    type: "assigned",
    title: "New assignment",
    message: "NWC-2026-0402 was assigned to you by Customer Care.",
    at: ago(8 * DAY),
    read: true,
    link: "/complaints/402",
  },
];

const listeners = new Set<() => void>();

function commit(next: AppNotification[]) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useNotifications(): AppNotification[] {
  return useSyncExternalStore(subscribe, () => state);
}

export function useUnreadCount(): number {
  const notifications = useNotifications();
  return notifications.filter((notification) => !notification.read).length;
}

export function setNotificationRead(id: string, read: boolean) {
  commit(state.map((item) => (item.id === id ? { ...item, read } : item)));
}

export function markAllNotificationsRead() {
  if (state.every((item) => item.read)) return;
  commit(state.map((item) => ({ ...item, read: true })));
}

export function dismissNotification(id: string) {
  commit(state.filter((item) => item.id !== id));
}
