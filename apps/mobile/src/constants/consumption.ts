import { Period } from "../types/consumption.types";

/**
 * Meters are read once a month by people on the ground, so only monthly usage can be shown.
 * When the upgraded meters send daily readings, change this to ["day", "week", "month"].
 * The tabs and the daily and weekly views come back by themselves.
 */
export const AVAILABLE_PERIODS: Period[] = ["month"];

/** Months shown in the monthly chart. */
export const MONTHS_SHOWN = 6;

/** Household goal used by the development mock data. Real goals come from the API. */
export const DAILY_GOAL_LITRES = 750;
export const MONTHLY_GOAL_LITRES = DAILY_GOAL_LITRES * 30;

/** Litres used between midnight and 5am above which we warn about a possible leak. */
export const OVERNIGHT_ALERT_LITRES = 90;

/** How far back each filter can browse. */
export const MAX_OFFSET_BACK: Record<Period, number> = { day: 30, week: 12, month: MONTHS_SHOWN - 1 };
