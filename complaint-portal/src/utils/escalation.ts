import type { Complaint, ProgressEntry } from "../types/complaints";

/** Placeholder service target: escalations waiting longer than this are flagged overdue. */
export const OVERDUE_HOURS = 48;

export function getEscalationEntry(complaint: Complaint): ProgressEntry | undefined {
  return [...complaint.history].reverse().find((entry) => entry.title.startsWith("Escalated"));
}

/** Timestamp (ms) when the complaint was escalated. Falls back to the received date. */
export function getEscalatedAt(complaint: Complaint): number {
  const entry = getEscalationEntry(complaint);
  return new Date(entry?.at ?? complaint.receivedAt).getTime();
}

export function isOverdue(waitingMs: number): boolean {
  return waitingMs > OVERDUE_HOURS * 3_600_000;
}

export function formatWaiting(waitingMs: number): string {
  const hours = Math.floor(waitingMs / 3_600_000);
  if (hours < 1) return "Under 1 hour";
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"}`;

  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"}`;
}
