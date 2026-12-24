export type Period = "day" | "week" | "month";

export interface ConsumptionBar {
  key: string;
  label: string; // short axis label, e.g. "Mon", "15", "7am"
  fullLabel: string; // readout label, e.g. "Mon 14 Dec", "7am – 8am"
  litres: number;
  future: boolean; // no data yet
  showLabel: boolean; // draw the axis label under this bar
}

/**
 * Everything the Consumption screen needs for one period.
 * The Express API should return this exact shape from
 * GET /api/account/consumption?period=day|week|month&offset=0|-1|-2...
 */
export interface ConsumptionSummary {
  period: Period;
  offset: number; // 0 = current period, -1 = previous, ...
  rangeLabel: string; // "Today", "This week", "December 2026"
  subLabel: string; // "Mon 21 Dec 2026"
  bars: ConsumptionBar[];
  totalLitres: number;
  averageLitres: number;
  averageLabel: string; // "Average per day"
  peak: { label: string; litres: number } | null;
  previousTotalLitres: number;
  previousLabel: string; // "yesterday", "last week", "last month"
  periodGoalLitres: number;
  periodGoalLabel: string; // "Daily goal", "Weekly goal", "Monthly goal"
  chartGoalLitres: number | null; // dashed goal line per bar (week and month)
  overnight: { flagged: string[]; litres: number };
  projectedLitres: number | null; // month only: estimate for the whole month
  daysLeft: number | null; // month only
  elapsedUnits: number; // hours, days elapsed in the period
}
