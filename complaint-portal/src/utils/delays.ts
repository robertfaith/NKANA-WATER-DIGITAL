import { clockStart, isPastTarget, type SlaTargets } from "../data/slaStore";
import type { Complaint, DelayCategory, DelayReason } from "../types/complaints";

export const delayCategories: DelayCategory[] = [
  "Waiting for spare parts or materials",
  "Major repair or excavation needed",
  "Site could not be accessed",
  "Customer could not be reached",
  "Waiting for another department",
  "Vehicle or equipment not available",
  "Bad weather",
  "Power outage",
  "Other",
];

export const MIN_EXPLANATION = 30;
export const MAX_EXPLANATION = 500;
export const MAX_EXTENSION_DAYS = 30;

const DAY = 86_400_000;

/** YYYY-MM-DD in local time, the format date inputs use. */
export function toDateInput(ms: number): string {
  const date = new Date(ms);
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export const newDateLimits = (now: number) => ({
  min: toDateInput(now + DAY),
  max: toDateInput(now + MAX_EXTENSION_DAYS * DAY),
});

export type DelayState =
  | "none" // on time
  | "unassigned" // late, and nobody has it
  | "needed" // late, no reason yet
  | "expired" // the new date passed too
  | "rejected"
  | "pending"
  | "accepted";

/** A reason given before the customer opened it again no longer counts. */
export const latestDelay = (complaint: Complaint): DelayReason | undefined => {
  const last = complaint.delays?.at(-1);
  return last && new Date(last.at).getTime() >= clockStart(complaint) ? last : undefined;
};

/** Waiting for a supervisor to approve the work is not the officer's delay, so the clock stops there. */
export function getDelayState(complaint: Complaint, targets: SlaTargets, now: number): DelayState {
  const measuredAt = complaint.submission ? new Date(complaint.submission.at).getTime() : now;
  if (!isPastTarget(complaint, targets, measuredAt)) return "none";
  if (complaint.assignedToId === null) return "unassigned";

  const delay = latestDelay(complaint);
  if (!delay) return "needed";
  if (delay.review && !delay.review.accepted) return "rejected";
  if (new Date(`${delay.newDate}T23:59:59`).getTime() < measuredAt) return "expired";
  return delay.review ? "accepted" : "pending";
}

/** True when the person working on it has to explain before they can go further. */
export const needsReason = (state: DelayState) =>
  state === "needed" || state === "expired" || state === "rejected";

export const delayLabels: Record<DelayState, string> = {
  none: "On time",
  unassigned: "Not assigned to anyone",
  needed: "No reason given",
  expired: "New date missed",
  rejected: "Reason rejected",
  pending: "Reason to review",
  accepted: "Reason accepted",
};

export interface DelayInput {
  category: DelayCategory | "";
  explanation: string;
  newDate: string;
}

const normalise = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");

/** Basic checks before a supervisor sees it. Returns one message per field that is wrong. */
export function validateDelay(
  input: DelayInput,
  previous: DelayReason[],
  now: number
): Partial<Record<keyof DelayInput, string>> {
  const errors: Partial<Record<keyof DelayInput, string>> = {};
  const text = normalise(input.explanation);
  const words = new Set(text.split(" ").filter((word) => word.length > 1));
  const { min, max } = newDateLimits(now);

  if (!input.category) errors.category = "Choose the main reason.";

  if (text.length < MIN_EXPLANATION || words.size < 5) {
    errors.explanation = `Explain what is holding it up and what you are doing about it, in at least ${MIN_EXPLANATION} characters.`;
  } else if (previous.some((delay) => normalise(delay.explanation) === text)) {
    errors.explanation = "This is the same explanation as before. Say what has changed.";
  }

  if (!input.newDate) errors.newDate = "Choose the new date.";
  else if (input.newDate < min || input.newDate > max) {
    errors.newDate = `Choose a date from tomorrow up to ${MAX_EXTENSION_DAYS} days ahead.`;
  }
  return errors;
}
