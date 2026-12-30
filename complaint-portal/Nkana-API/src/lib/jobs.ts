import { prisma } from '../config/db';
import { config } from '../config/env';
import { backupIfDue } from './backup';
import { changeComplaint, referenceOf, supervisorsOf } from './complaints';
import { isExcused, lateness } from './delays';
import { getSettings } from './settings';
import { sendQueuedSms } from './sms';

/** Late complaints move up by themselves: first to the supervisor, then to management at twice the target. */
export async function escalateLate(now = Date.now()) {
  const { sla } = await getSettings();
  const open = await prisma.complaint.findMany({
    where: { status: { not: 'Resolved' }, parentId: null, escalationLevel: { lt: 2 } },
    include: { delays: { orderBy: { at: 'asc' } } },
  });
  for (const complaint of open) {
    const late = lateness(complaint, sla, now);
    const level = late > 2 ? 2 : late > 1 ? 1 : 0;
    if (level <= complaint.escalationLevel || isExcused(complaint, now)) continue;

    await changeComplaint(complaint.id, { name: 'System' }, { escalationLevel: complaint.escalationLevel, status: { not: 'Resolved' } }, (c) => ({
      data: { escalationLevel: level, ...(!c.submittedAt && { status: 'Escalated' }) },
      title: level === 2 ? 'Escalated to management because it is very late' : 'Escalated to the supervisor because it is late',
      staff: {
        where: level === 2 ? { role: 'MANAGEMENT' } : supervisorsOf(c.branch),
        notice: { type: 'escalated', title: level === 2 ? 'Complaint very late' : 'Complaint late', message: `${referenceOf(c)} is past its target time.` },
      },
    })).catch((error: unknown) => {
      // Resolved or escalated by someone else a moment ago
      if ((error as { status?: number }).status !== 404) throw error;
    });
  }
}

const cleanUp = () => {
  const expired = { where: { expiresAt: { lt: new Date() } } };
  return Promise.all([prisma.session.deleteMany(expired), prisma.customerSession.deleteMany(expired), prisma.applicantSession.deleteMany(expired), prisma.oneTimeCode.deleteMany(expired)]);
};

const every = (minutes: number, name: string, job: () => Promise<unknown>) => {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await job();
    } catch (error) {
      console.error(`${name} failed:`, (error as Error).message);
    } finally {
      running = false;
    }
  };
  void run();
  setInterval(run, minutes * 60_000).unref();
};

export function startJobs() {
  every(5, 'Escalating late complaints', () => escalateLate());
  every(60, 'Backup', backupIfDue);
  every(60, 'Clean-up', cleanUp);
  if (config.SMS_PROVIDER !== 'none') every(1, 'Text messages', sendQueuedSms);
}
