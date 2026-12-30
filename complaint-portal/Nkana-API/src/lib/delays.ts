import type { Complaint, DelayReason } from '@prisma/client';
import type { Priority, Settings } from './settings';

type Timed = Pick<Complaint, 'status' | 'priority' | 'receivedAt' | 'reopenedAt' | 'submittedAt'> & { delays: DelayReason[] };

const HOUR = 3_600_000;
export const dayText = (ms: number) => {
  const date = new Date(ms);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

/** How many times over its target a complaint is. Above 1 means late. Waiting for approval stops the clock. */
export function lateness(c: Timed, sla: Settings['sla'], now: number): number {
  if (c.status === 'Resolved') return 0;
  const start = (c.reopenedAt ?? c.receivedAt).getTime();
  return ((c.submittedAt?.getTime() ?? now) - start) / ((sla[c.priority as Priority] ?? 120) * HOUR);
}

/** The last reason counts, while its new date has not passed. */
const current = (c: Timed, now: number) => {
  const last = c.delays.at(-1);
  if (!last || (c.reopenedAt && last.at < c.reopenedAt)) return undefined;
  const measured = c.submittedAt?.getTime() ?? now;
  return new Date(`${last.newDate}T23:59:59`).getTime() >= measured ? last : undefined;
};

/** Late, and the person working on it still has to explain why. */
export const mustExplain = (c: Timed, sla: Settings['sla'], now: number) => {
  const reason = current(c, now);
  return lateness(c, sla, now) > 1 && (!reason || reason.accepted === false);
};
export const isExcused = (c: Timed, now: number) => current(c, now)?.accepted === true;
