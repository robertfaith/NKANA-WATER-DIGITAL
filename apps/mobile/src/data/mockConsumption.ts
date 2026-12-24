import { DAILY_GOAL_LITRES, MAX_OFFSET_BACK, OVERNIGHT_ALERT_LITRES } from "../constants/consumption";
import { ConsumptionBar, ConsumptionSummary, Period } from "../types/consumption.types";

/**
 * Demonstration meter data. It is generated (not random on every render): the same
 * date always gives the same numbers. Month-to-date is scaled to 19 m³ so it matches
 * the dashboard, and previous months follow the dashboard history.
 */
const BASE_DAILY = 800;
const CURRENT_MONTH_TARGET_LITRES = 19000;
const PREVIOUS_MONTH_TOTALS_M3 = [24, 26, 20, 22, 18]; // most recent first
const HOUR_WEIGHTS = [0.5, 0.5, 0.5, 0.5, 1, 5, 9, 10, 8, 5, 4, 4, 5, 4, 3, 3, 4, 6, 9, 10, 8, 5, 3, 2];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/* ------------------------------ date helpers ------------------------------ */
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
const dateSeed = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const shortDate = (d: Date) => `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
const hourText = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h % 24 < 12 ? "am" : "pm"}`;

/** Small deterministic random generator (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ----------------------------- generation model ---------------------------- */
function rawDay(date: Date): number {
  const r = rng(dateSeed(date))();
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  return BASE_DAILY * (weekend ? 1.18 : 0.96) * (0.82 + 0.36 * r);
}

/** Share of the day's water used in each hour. Yesterday gets a small overnight leak for the demo. */
function hourShares(date: Date, now: Date): number[] {
  const rand = rng(dateSeed(date) * 31 + 7);
  const leak = sameDay(date, addDays(now, -1));
  const weights = HOUR_WEIGHTS.map((base, h) => {
    let v = base * (0.8 + 0.4 * rand());
    if (leak && h >= 1 && h <= 4) v += 3.5;
    return v;
  });
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((v) => v / sum);
}

const pastMonthScale = new Map<string, number>();

function monthScale(year: number, month: number, now: Date): number {
  const isCurrent = year === now.getFullYear() && month === now.getMonth();

  if (!isCurrent) {
    const key = `${year}-${month}`;
    const cached = pastMonthScale.get(key);
    if (cached) return cached;
    const monthsBack = (now.getFullYear() - year) * 12 + (now.getMonth() - month);
    const target = (PREVIOUS_MONTH_TOTALS_M3[monthsBack - 1] ?? 21) * 1000;
    let raw = 0;
    for (let d = 1; d <= daysInMonth(year, month); d++) raw += rawDay(new Date(year, month, d));
    const scale = target / raw;
    pastMonthScale.set(key, scale);
    return scale;
  }

  const today = now.getDate();
  const todayStart = startOfDay(now);
  const shares = hourShares(todayStart, now);
  let fraction = 0;
  for (let h = 0; h <= now.getHours(); h++) fraction += shares[h];

  let raw = rawDay(todayStart) * fraction;
  for (let d = 1; d < today; d++) raw += rawDay(new Date(year, month, d));

  const target = today >= 5 ? CURRENT_MONTH_TARGET_LITRES : BASE_DAILY * (today - 1 + fraction);
  return target / raw;
}

interface HourPoint {
  litres: number;
  future: boolean;
}

function hourlyLitres(date: Date, now: Date): HourPoint[] {
  const todayStart = startOfDay(now);
  if (date.getTime() > todayStart.getTime()) {
    return Array.from({ length: 24 }, () => ({ litres: 0, future: true }));
  }
  const total = rawDay(date) * monthScale(date.getFullYear(), date.getMonth(), now);
  const shares = hourShares(date, now);
  const isToday = sameDay(date, now);
  return shares.map((share, h) => {
    const future = isToday && h > now.getHours();
    return { litres: future ? 0 : total * share, future };
  });
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const dayTotal = (date: Date, now: Date) => sum(hourlyLitres(date, now).map((h) => h.litres));
const nightLitres = (date: Date, now: Date) =>
  sum(hourlyLitres(date, now).slice(0, 5).map((h) => h.litres));

/* --------------------------------- builder --------------------------------- */
export function buildConsumption(period: Period, rawOffset: number, now: Date = new Date()): ConsumptionSummary {
  const offset = Math.min(0, Math.max(-MAX_OFFSET_BACK[period], rawOffset));
  const todayStart = startOfDay(now);

  /* -------------------------------- DAY -------------------------------- */
  if (period === "day") {
    const anchor = addDays(todayStart, offset);
    const hours = hourlyLitres(anchor, now);
    const bars: ConsumptionBar[] = hours.map((h, i) => ({
      key: `h${i}`,
      label: hourText(i),
      fullLabel: `${hourText(i)} – ${hourText(i + 1)}`,
      litres: h.litres,
      future: h.future,
      showLabel: i % 6 === 0,
    }));

    const elapsed = offset === 0 ? now.getHours() + 1 : 24;
    const total = sum(bars.map((b) => b.litres));
    const prevHours = hourlyLitres(addDays(anchor, -1), now);
    const previousTotal = sum(prevHours.slice(0, elapsed).map((h) => h.litres));
    const night = nightLitres(anchor, now);

    return {
      period,
      offset,
      rangeLabel: offset === 0 ? "Today" : offset === -1 ? "Yesterday" : shortDate(anchor),
      subLabel: `${shortDate(anchor)} ${anchor.getFullYear()}`,
      bars,
      totalLitres: total,
      averageLitres: total / elapsed,
      averageLabel: "Average per hour",
      peak: peakOf(bars),
      previousTotalLitres: previousTotal,
      previousLabel: "yesterday",
      periodGoalLitres: DAILY_GOAL_LITRES,
      periodGoalLabel: "Daily goal",
      chartGoalLitres: null,
      overnight: {
        flagged: night >= OVERNIGHT_ALERT_LITRES ? [shortDate(anchor)] : [],
        litres: night,
      },
      projectedLitres: null,
      daysLeft: null,
      elapsedUnits: elapsed,
    };
  }

  /* -------------------------------- WEEK ------------------------------- */
  if (period === "week") {
    const mondayIndex = (todayStart.getDay() + 6) % 7;
    const weekStart = addDays(todayStart, -mondayIndex + offset * 7);
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

    const bars: ConsumptionBar[] = days.map((d, i) => {
      const future = d.getTime() > todayStart.getTime();
      return {
        key: `d${i}`,
        label: WEEKDAYS[d.getDay()],
        fullLabel: shortDate(d),
        litres: future ? 0 : dayTotal(d, now),
        future,
        showLabel: true,
      };
    });

    const elapsed = bars.filter((b) => !b.future).length;
    const total = sum(bars.map((b) => b.litres));
    const prevStart = addDays(weekStart, -7);
    const previousTotal = sum(
      Array.from({ length: elapsed }, (_, i) => dayTotal(addDays(prevStart, i), now)),
    );
    const flagged = days
      .filter((d) => d.getTime() <= todayStart.getTime() && nightLitres(d, now) >= OVERNIGHT_ALERT_LITRES)
      .map(shortDate);
    const last = addDays(weekStart, 6);

    return {
      period,
      offset,
      rangeLabel:
        offset === 0
          ? "This week"
          : offset === -1
            ? "Last week"
            : `${weekStart.getDate()} ${MONTHS[weekStart.getMonth()]} – ${last.getDate()} ${MONTHS[last.getMonth()]}`,
      subLabel: `${weekStart.getDate()} ${MONTHS[weekStart.getMonth()]} – ${last.getDate()} ${MONTHS[last.getMonth()]} ${last.getFullYear()}`,
      bars,
      totalLitres: total,
      averageLitres: elapsed > 0 ? total / elapsed : 0,
      averageLabel: "Average per day",
      peak: peakOf(bars),
      previousTotalLitres: previousTotal,
      previousLabel: "last week",
      periodGoalLitres: DAILY_GOAL_LITRES * 7,
      periodGoalLabel: "Weekly goal",
      chartGoalLitres: DAILY_GOAL_LITRES,
      overnight: { flagged, litres: 0 },
      projectedLitres: null,
      daysLeft: null,
      elapsedUnits: elapsed,
    };
  }

  /* -------------------------------- MONTH ------------------------------ */
  const base = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const year = base.getFullYear();
  const month = base.getMonth();
  const dim = daysInMonth(year, month);
  const days = Array.from({ length: dim }, (_, i) => new Date(year, month, i + 1));

  const bars: ConsumptionBar[] = days.map((d, i) => {
    const future = d.getTime() > todayStart.getTime();
    return {
      key: `d${i}`,
      label: String(i + 1),
      fullLabel: shortDate(d),
      litres: future ? 0 : dayTotal(d, now),
      future,
      showLabel: i === 0 || (i + 1) % 5 === 0,
    };
  });

  const elapsed = bars.filter((b) => !b.future).length;
  const total = sum(bars.map((b) => b.litres));
  const prevBase = new Date(year, month - 1, 1);
  const prevDim = daysInMonth(prevBase.getFullYear(), prevBase.getMonth());
  const compareDays = offset === 0 ? Math.min(elapsed, prevDim) : prevDim;
  const previousTotal = sum(
    Array.from({ length: compareDays }, (_, i) =>
      dayTotal(new Date(prevBase.getFullYear(), prevBase.getMonth(), i + 1), now),
    ),
  );
  const flagged = days
    .filter((d) => d.getTime() <= todayStart.getTime() && nightLitres(d, now) >= OVERNIGHT_ALERT_LITRES)
    .map(shortDate);

  return {
    period,
    offset,
    rangeLabel: offset === 0 ? "This month" : offset === -1 ? "Last month" : `${MONTH_NAMES[month]} ${year}`,
    subLabel: `${MONTH_NAMES[month]} ${year}`,
    bars,
    totalLitres: total,
    averageLitres: elapsed > 0 ? total / elapsed : 0,
    averageLabel: "Average per day",
    peak: peakOf(bars),
    previousTotalLitres: previousTotal,
    previousLabel: "last month",
    periodGoalLitres: DAILY_GOAL_LITRES * dim,
    periodGoalLabel: "Monthly goal",
    chartGoalLitres: DAILY_GOAL_LITRES,
    overnight: { flagged, litres: 0 },
    projectedLitres: offset === 0 && elapsed > 0 ? (total / elapsed) * dim : null,
    daysLeft: offset === 0 ? dim - elapsed : null,
    elapsedUnits: elapsed,
  };
}

function peakOf(bars: ConsumptionBar[]): { label: string; litres: number } | null {
  let best: ConsumptionBar | null = null;
  for (const b of bars) if (!b.future && (!best || b.litres > best.litres)) best = b;
  return best && best.litres > 0 ? { label: best.fullLabel, litres: best.litres } : null;
}
