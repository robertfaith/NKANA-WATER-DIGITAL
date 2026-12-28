import type { Complaint } from "../types/complaints";

const DAY = 86_400_000;
const HOUR = 3_600_000;

/** Placeholder: work that has been in progress longer than this is flagged as stalled. Set your real target. */
export const STALLED_DAYS = 3;

/** When work started, taken from the complaint's history. Falls back to the date received. */
export function getStartedAt(complaint: Complaint): number {
  const entry = complaint.history.find((item) => item.title === "Work started");
  return new Date(entry?.at ?? complaint.receivedAt).getTime();
}

export function isStalled(elapsedMs: number): boolean {
  return elapsedMs > STALLED_DAYS * DAY;
}

export function formatElapsed(elapsedMs: number): string {
  const hours = Math.floor(elapsedMs / HOUR);
  if (hours < 1) return "Under 1 hour";
  if (hours < 48) return `${hours} ${hours === 1 ? "hour" : "hours"}`;

  const days = Math.floor(hours / 24);
  return `${days} days`;
}
