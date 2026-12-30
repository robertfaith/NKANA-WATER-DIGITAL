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
 * GET /account/consumption?period=day|week|month&offset=0|-1|-2...
 *
 * For "month" there is one bar for each of the last six meter readings, oldest first, whatever the
 * offset. The totals describe the month the offset points to (0 = the latest reading).
 * Day and week need meters that send readings every day.
 */
export interface ConsumptionSummary {
  period: Period;
  offset: number; // 0 = current period, -1 = previous, ...
  rangeLabel: string; // "Today", "This week", "December 2026"
  subLabel: string; // "Mon 21 Dec 2026"
  bars: ConsumptionBar[];
  totalLitres: number;
  averageLitres: number;
  averageLabel: string; // "Average per day", or "Monthly average"
  peak: { label: string; litres: number } | null;
  previousTotalLitres: number;
  previousLabel: string; // "yesterday", "last week", "last month"
  periodGoalLitres: number;
  periodGoalLabel: string; // "Daily goal", "Weekly goal", "Monthly goal"
  chartGoalLitres: number | null; // dashed goal line per bar
  overnight: { flagged: string[]; litres: number };
  projectedLitres: number | null; // estimate for the whole period; null for monthly readings
  daysLeft: number | null;
  elapsedUnits: number; // hours, days elapsed in the period
}
