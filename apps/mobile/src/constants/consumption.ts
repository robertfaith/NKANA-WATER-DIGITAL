import { Period } from "../types/consumption.types";

/** Household goal used by the development mock data. Real goals come from the API. */
export const DAILY_GOAL_LITRES = 750;

/** Litres used between midnight and 5am above which we warn about a possible leak. */
export const OVERNIGHT_ALERT_LITRES = 90;

/** How far back each filter can browse. */
export const MAX_OFFSET_BACK: Record<Period, number> = { day: 30, week: 12, month: 5 };
