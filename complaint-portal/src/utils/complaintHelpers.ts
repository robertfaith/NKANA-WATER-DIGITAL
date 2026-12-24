import type { Complaint } from "../types/complaints";

export const progressSteps = ["Received", "Assigned", "In Progress", "Resolved"] as const;

/** Which of the four steps have been reached. */
export function getStepState(complaint: Complaint): boolean[] {
  return [
    true,
    complaint.assignedToId !== null,
    ["In Progress", "Escalated", "Resolved"].includes(complaint.status),
    complaint.status === "Resolved",
  ];
}

export function getProgress(complaint: Complaint): number {
  return getStepState(complaint).filter(Boolean).length * 25;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
