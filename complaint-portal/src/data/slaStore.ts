import type { Complaint, ComplaintPriority } from "../types/complaints";
import { saveSettings, settingsStore } from "./settingsStore";

/** Hours allowed to resolve a complaint, by priority. */
export type SlaTargets = Record<ComplaintPriority, number>;

export const useSlaTargets = (): SlaTargets => settingsStore.use().sla;
export const saveSlaTargets = (sla: SlaTargets) => saveSettings({ sla });

/** The clock starts when it was received, or again when the customer says it is not fixed. */
export const clockStart = (complaint: Complaint) =>
  new Date(complaint.reopenedAt ?? complaint.receivedAt).getTime();

/** True when an unresolved complaint has been open longer than its target. */
export function isPastTarget(complaint: Complaint, targets: SlaTargets, now: number): boolean {
  if (complaint.status === "Resolved") return false;
  return now - clockStart(complaint) > targets[complaint.priority] * 3_600_000;
}
