import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { notifyStaff, type StaffUser } from './complaints';
import { HttpError } from './http';
import { queueSms } from './sms';

export const applicationTypes = ['New water connection', 'Sewer connection', 'Reconnection', 'Meter relocation or replacement'] as const;
/** These are about an account that already exists. */
export const needsAccount = (type: string) => type === 'Reconnection' || type === 'Meter relocation or replacement';
export const MAX_DOCUMENTS = 10;

export const applicationReference = (a: { id: number; submittedAt: Date }) => `NWA-${a.submittedAt.getFullYear()}-${String(a.id).padStart(4, '0')}`;

/** Branch managers see their own branch. An application has no branch until someone chooses it. */
export const applicationsFor = (user: StaffUser): Prisma.ApplicationWhereInput =>
  user.role === 'BRANCH_MANAGER' ? { branch: user.branch ?? '' } : {};

export const withDetails = {
  events: { orderBy: { at: 'asc' } },
  documents: { orderBy: { createdAt: 'asc' } },
  customer: true,
} satisfies Prisma.ApplicationInclude;
export type FullApplication = Prisma.ApplicationGetPayload<{ include: typeof withDetails }>;

interface Change {
  data?: Prisma.ApplicationUncheckedUpdateInput;
  documents?: { name: string; file: string }[];
  title: string;
  note?: string;
  /** What the applicant reads, in the app and as a text message. Never put staff names in it. */
  publicText?: string;
  staff?: { where: Prisma.EmployeeWhereInput; title: string; message: string };
}

/** The only way an application changes. Locked, so two people cannot both decide the same one. */
export async function changeApplication(
  id: number,
  actor: { id?: string; name: string },
  visible: Prisma.ApplicationWhereInput,
  decide: (a: FullApplication) => Change,
): Promise<FullApplication> {
  const { row, change } = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Application" WHERE id = ${id} FOR UPDATE`;
    const before = await tx.application.findFirst({ where: { AND: [{ id }, visible] }, include: withDetails });
    if (!before) throw new HttpError(404, 'Application not found.');
    const change = decide(before);
    await tx.applicationEvent.create({
      data: { applicationId: id, title: change.title, note: change.note?.trim() || null, actor: actor.name, actorId: actor.id, publicText: change.publicText },
    });
    if (change.staff)
      await notifyStaff(tx, change.staff.where, { type: 'unassigned', title: change.staff.title, message: change.staff.message, link: `/applications/${id}` }, actor.id);
    // Everyone who can open the account sees this, so it says nothing about the application itself
    if (change.publicText && actor.id && before.customerId)
      await tx.customerNotification.create({
        data: { customerId: before.customerId, category: 'request', title: `News about application ${applicationReference(before)}`, body: 'Open it to see what happens next.', route: '/service/water-application' },
      });
    const row = await tx.application.update({
      where: { id },
      data: { ...change.data, ...(change.documents && { documents: { create: change.documents } }) },
      include: withDetails,
    });
    return { row, change };
  });
  if (change.publicText && actor.id) await queueSms(row.phone, `Nkana Water, application ${applicationReference(row)}: ${change.publicText}`);
  return row;
}
