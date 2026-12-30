import type { SlaTargets } from "../data/slaStore";
import type { Complaint, ComplaintCategory } from "../types/complaints";
import { categories, getResolvedAt } from "./reportStats";

export interface ReportRow {
  name: string;
  /** Counts every customer's report, including those joined to another. */
  received: number;
  resolved: number;
  onTime: number;
  late: number;
  averageHours: number | null;
}

/** Calendar months as YYYY-MM, newest first. */
export function lastMonths(now: Date, count = 12) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    return {
      value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
    };
  });
}

const ms = (iso: string) => new Date(iso).getTime();

export function buildRegulatorReport(all: Complaint[], month: string, targets: SlaTargets, now: number) {
  const [year, number] = month.split("-").map(Number);
  const from = new Date(year, number - 1, 1).getTime();
  const to = new Date(year, number, 1).getTime();
  const received = all.filter((c) => ms(c.receivedAt) >= from && ms(c.receivedAt) < to);

  const limit = (c: Complaint) => ms(c.receivedAt) + targets[c.priority] * 3_600_000;
  // A complaint the customer opened again is timed from the first report, so repeat work counts as late
  const isLate = (c: Complaint) => (getResolvedAt(c) ?? now) > limit(c);
  const reports = (list: Complaint[]) => list.reduce((sum, c) => sum + 1 + c.duplicates.length, 0);

  const row = (name: string, list: Complaint[]): ReportRow => {
    const done = list.filter((c) => c.status === "Resolved");
    const hours = done.map((c) => (getResolvedAt(c)! - ms(c.receivedAt)) / 3_600_000);
    return {
      name,
      received: reports(list),
      resolved: reports(done),
      onTime: reports(done.filter((c) => !isLate(c))),
      late: reports(list.filter(isLate)),
      averageHours: hours.length === 0 ? null : hours.reduce((a, b) => a + b, 0) / hours.length,
    };
  };

  const total = row("All complaints", received);
  const late = received.filter(isLate);
  const reasons = new Map<string, number>();
  for (const c of late) {
    const reason = c.delays?.filter((d) => d.review?.accepted).at(-1)?.category ?? "No accepted reason";
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  }
  const resolved = received.filter((c) => c.status === "Resolved");
  return {
    total,
    byCategory: categories.map((name: ComplaintCategory) => row(name, received.filter((c) => c.category === name))),
    byBranch: [...new Set(received.map((c) => c.branch))].sort().map((name) => row(name, received.filter((c) => c.branch === name))),
    reasons: [...reasons].sort((a, b) => b[1] - a[1]),
    late: late.sort((a, b) => ms(a.receivedAt) - ms(b.receivedAt)),
    confirmed: resolved.filter((c) => c.confirmedAt).length,
    jobsResolved: resolved.length,
    reopened: received.filter((c) => c.reopenedCount > 0).length,
  };
}
