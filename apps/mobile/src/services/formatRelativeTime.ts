import { formatDate } from "../utils/formatDate";

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayDiff = (iso: string, now: Date) =>
  Math.round((startOfDay(now).getTime() - startOfDay(new Date(iso)).getTime()) / 86_400_000);

/** "Just now", "25 min ago", "2 h ago", "Yesterday, 15:00", "10 Dec 2026" */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;

  const minutes = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 60_000));
  const days = dayDiff(iso, now);

  if (days <= 0) {
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;
    return `${Math.floor(minutes / 60)} h ago`;
  }
  if (days === 1) {
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `Yesterday, ${hh}:${mm}`;
  }
  return formatDate(iso);
}

export type DateGroup = "Today" | "Yesterday" | "Last 7 days" | "Earlier";

export function dateGroup(iso: string, now: Date = new Date()): DateGroup {
  const days = dayDiff(iso, now);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days <= 7) return "Last 7 days";
  return "Earlier";
}
