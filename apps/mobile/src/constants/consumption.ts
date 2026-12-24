import { Period } from "../types/consumption.types";

/** Demonstration household goal. A real goal can come from the account settings. */
export const DAILY_GOAL_LITRES = 750;

/** Litres used between midnight and 5am above which we warn about a possible leak. */
export const OVERNIGHT_ALERT_LITRES = 90;

/** How far back each filter can browse. */
export const MAX_OFFSET_BACK: Record<Period, number> = { day: 30, week: 12, month: 5 };
