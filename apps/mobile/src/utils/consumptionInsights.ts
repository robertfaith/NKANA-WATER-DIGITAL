import { Ionicons } from "@expo/vector-icons";
import { ConsumptionSummary } from "../types/consumption.types";
import { formatVolume } from "./formatVolume";

type IconName = keyof typeof Ionicons.glyphMap;

export interface Insight {
  id: string;
  tone: "good" | "warn" | "info" | "danger";
  icon: IconName;
  title: string;
  text: string;
  action?: { label: string; route: "/service/report-leak" | "/service/make-payment" };
}

export interface Tip {
  id: string;
  icon: IconName;
  title: string;
  text: string;
}

export interface InsightContext {
  prepaid: boolean;
  creditM3: number;
}

/** Percentage change versus the previous period, or null when there is nothing to compare. */
export function compare(summary: ConsumptionSummary): { pct: number; diffLitres: number } | null {
  if (summary.previousTotalLitres <= 0 || summary.totalLitres <= 0) return null;
  const diffLitres = summary.totalLitres - summary.previousTotalLitres;
  return { pct: Math.round((diffLitres / summary.previousTotalLitres) * 100), diffLitres };
}

export function buildInsights(s: ConsumptionSummary, ctx: InsightContext): Insight[] {
  const out: Insight[] = [];
  const now = s.offset === 0;

  // 1. Possible leak (most important, shown first)
  if (s.overnight.flagged.length > 0) {
    if (s.period === "day") {
      out.push({
        id: "leak",
        tone: "danger",
        icon: "alert-circle",
        title: "Possible leak: water used overnight",
        text: `${formatVolume(s.overnight.litres)} was used between midnight and 5am, when most people are asleep. Check for dripping taps or a running toilet. You can also turn off every tap and see if your meter still moves.`,
        action: { label: "Report a leak", route: "/service/report-leak" },
      });
    } else {
      const days = s.overnight.flagged.slice(0, 3).join(", ");
      out.push({
        id: "leak",
        tone: "danger",
        icon: "alert-circle",
        title: "Unusual overnight usage",
        text: `We noticed higher than normal water use between midnight and 5am on ${days}. This can mean a leak. Check taps and toilets.`,
        action: { label: "Report a leak", route: "/service/report-leak" },
      });
    }
  }

  // 2. Comparison with the previous period
  const cmp = compare(s);
  if (cmp) {
    const sofar = now ? " so far" : "";
    if (Math.abs(cmp.pct) < 3) {
      out.push({
        id: "compare",
        tone: "info",
        icon: "swap-horizontal",
        title: `About the same as ${s.previousLabel}`,
        text: `Your usage${sofar} is steady compared with ${s.previousLabel}.`,
      });
    } else if (cmp.pct < 0) {
      out.push({
        id: "compare",
        tone: "good",
        icon: "trending-down",
        title: `${Math.abs(cmp.pct)}% less than ${s.previousLabel}`,
        text: `Well done. You have used ${formatVolume(Math.abs(cmp.diffLitres))} less${sofar}. Keep it up.`,
      });
    } else {
      out.push({
        id: "compare",
        tone: "warn",
        icon: "trending-up",
        title: `${cmp.pct}% more than ${s.previousLabel}`,
        text: `That is ${formatVolume(cmp.diffLitres)} extra${sofar}. Shorter showers and fixing drips can bring it down.`,
      });
    }
  }

  // 3. Month projection with a clear daily target
  if (s.period === "month" && s.projectedLitres !== null && s.daysLeft !== null) {
    const goal = s.periodGoalLitres;
    if (s.projectedLitres > goal) {
      const left = goal - s.totalLitres;
      const text =
        left > 0 && s.daysLeft > 0
          ? `At this pace you will use about ${formatVolume(s.projectedLitres)} this month, above your ${formatVolume(goal)} goal. Aim for about ${formatVolume(left / s.daysLeft)} a day for the rest of the month to stay within it.`
          : `You have already passed your ${formatVolume(goal)} goal for this month.`;
      out.push({ id: "projection", tone: "warn", icon: "flag", title: "Heading over your monthly goal", text });
    } else {
      out.push({
        id: "projection",
        tone: "good",
        icon: "flag",
        title: "On track for your monthly goal",
        text: `At this pace you will use about ${formatVolume(s.projectedLitres)} this month, within your ${formatVolume(goal)} goal.`,
      });
    }
  }

  // 4. Peak
  if (s.peak) {
    out.push({
      id: "peak",
      tone: "info",
      icon: "analytics",
      title: s.period === "day" ? "Your busiest hour" : s.period === "week" ? "Your busiest day this week" : "Your busiest day this month",
      text:
        s.period === "day"
          ? `Most water was used ${s.peak.label} (${formatVolume(s.peak.litres)}). Spreading laundry and showers across the day helps.`
          : `${s.peak.label} was the highest at ${formatVolume(s.peak.litres)}.`,
    });
  }

  // 5. Prepaid: how long the credit will last
  if (ctx.prepaid && s.period !== "day" && s.averageLitres > 0) {
    const days = Math.floor((ctx.creditM3 * 1000) / s.averageLitres);
    out.push({
      id: "credit",
      tone: days < 7 ? "warn" : "info",
      icon: "wallet",
      title: `Your credit lasts about ${days} day${days === 1 ? "" : "s"}`,
      text: `You have ${ctx.creditM3} m³ left. At your average of ${formatVolume(s.averageLitres)} a day, buy more before it runs out.`,
      action: { label: "Buy water credit", route: "/service/make-payment" },
    });
  }

  return out;
}

const TIP_POOL: Tip[] = [
  { id: "drips", icon: "water-outline", title: "Fix drips early", text: "A dripping tap or a running toilet wastes water all day and night. Repair them quickly." },
  { id: "shower", icon: "time-outline", title: "Keep showers short", text: "Trim a minute or two off each shower. Over a month it adds up." },
  { id: "garden", icon: "sunny-outline", title: "Water plants early", text: "Water the garden in the early morning or evening so less evaporates." },
  { id: "teeth", icon: "leaf-outline", title: "Turn the tap off", text: "Switch off the tap while brushing your teeth or washing dishes." },
  { id: "loads", icon: "shirt-outline", title: "Wash full loads", text: "Wait until you have a full load of laundry before washing." },
  { id: "bucket", icon: "car-outline", title: "Use a bucket", text: "Wash the car with a bucket instead of a running hose." },
];

/** Three tips, with the most relevant first. */
export function pickTips(s: ConsumptionSummary): Tip[] {
  const priority: string[] = [];
  if (s.overnight.flagged.length > 0) priority.push("drips");
  if (s.peak && s.period === "day") priority.push("shower");
  const cmp = compare(s);
  if (cmp && cmp.pct > 3) priority.push("shower", "teeth");

  const rotate = Math.abs(s.offset) % TIP_POOL.length;
  const rest = [...TIP_POOL.slice(rotate), ...TIP_POOL.slice(0, rotate)];
  const ordered = [...priority, ...rest.map((t) => t.id)];
  const unique = ordered.filter((id, i) => ordered.indexOf(id) === i).slice(0, 3);
  return unique.map((id) => TIP_POOL.find((t) => t.id === id)!);
}
