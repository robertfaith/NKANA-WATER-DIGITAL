import { Prisma, type Employee } from '@prisma/client';
import { prisma } from '../config/db';
import { HttpError } from './http';
import { queueSms } from './sms';

type Tx = Prisma.TransactionClient;
type Role = Employee['role'];
export type StaffUser = { id: string; name: string; role: Role; branch: string | null };

export const approvers: Role[] = ['DEPARTMENT_SUPERVISOR', 'BRANCH_MANAGER', 'SYSTEM_ADMIN', 'ADMIN'];
export const assigners: Role[] = [...approvers, 'CUSTOMER_SERVICE', 'MANAGEMENT'];

/** Branch managers only ever see their own branch. */
export const visibleTo = (user: StaffUser): Prisma.ComplaintWhereInput =>
  user.role === 'BRANCH_MANAGER' ? { branch: user.branch ?? '' } : {};

export const full = {
  events: { orderBy: { at: 'asc' } },
  photos: { orderBy: { createdAt: 'asc' } },
  delays: { orderBy: { at: 'asc' } },
  customer: true,
  duplicates: { include: { customer: true, photos: true } },
} satisfies Prisma.ComplaintInclude;
export type FullComplaint = Prisma.ComplaintGetPayload<{ include: typeof full }>;

export const referenceOf = (c: { id: number; receivedAt: Date }) =>
  `NWC-${c.receivedAt.getFullYear()}-${String(c.id).padStart(4, '0')}`;

/** The shape the staff portal works with. */
export function toPortal(c: FullComplaint) {
  const photo = (p: { id: string; stage: string }) => ({ id: p.id, stage: p.stage });
  return {
    id: String(c.id),
    reference: referenceOf(c),
    kind: c.kind,
    subject: c.subject,
    description: c.description,
    category: c.category,
    topic: c.topic ?? undefined,
    status: c.status,
    priority: c.priority,
    branch: c.branch,
    receivedAt: c.receivedAt,
    assignedToId: c.assignedToId,
    customerAccount: c.customer?.accountNumber,
    contactNumber: c.contactNumber ?? undefined,
    landmark: c.landmark ?? undefined,
    gps: c.latitude !== null && c.longitude !== null
      ? { latitude: c.latitude, longitude: c.longitude, accuracyMetres: c.accuracy ?? 0 } : undefined,
    overflowing: c.overflowing,
    submission: c.submittedAt
      ? { note: c.submissionNote ?? '', at: c.submittedAt, by: c.submittedBy ?? '', byId: c.submittedById ?? '' } : undefined,
    materials: c.materials ?? undefined,
    resolvedAt: c.resolvedAt ?? undefined,
    reopenedAt: c.reopenedAt ?? undefined,
    reopenedCount: c.reopenedCount,
    confirmedAt: c.confirmedAt ?? undefined,
    photos: c.photos.map(photo),
    duplicates: c.duplicates.map((d) => ({
      id: String(d.id),
      reference: referenceOf(d),
      receivedAt: d.receivedAt,
      customerName: d.customer?.name,
      contactNumber: d.contactNumber ?? undefined,
      photos: d.photos.map(photo),
    })),
    delays: c.delays.map((d) => ({
      id: d.id, category: d.category, explanation: d.explanation, newDate: d.newDate, at: d.at, by: d.by, byStaffId: d.byStaffId,
      review: d.accepted === null ? undefined
        : { accepted: d.accepted, comment: d.reviewComment ?? undefined, by: d.reviewedBy ?? '', at: d.reviewedAt },
    })),
    history: c.events.map((e) => ({ id: e.id, at: e.at, title: e.title, note: e.note ?? undefined, actor: e.actor })),
  };
}

interface Notice { type: string; title: string; message: string; link?: string }

export async function notifyStaff(tx: Tx, where: Prisma.EmployeeWhereInput, notice: Notice, exceptId?: string) {
  const people = await tx.employee.findMany({ where: { ...where, active: true, NOT: { id: exceptId ?? '' } }, select: { id: true } });
  await tx.staffNotification.createMany({ data: people.map((p) => ({ ...notice, employeeId: p.id })) });
}

/** Supervisors, and the manager of that branch. */
export const supervisorsOf = (branch: string): Prisma.EmployeeWhereInput => ({
  OR: [{ role: 'DEPARTMENT_SUPERVISOR' }, { role: 'BRANCH_MANAGER', branch }],
});

export interface Change {
  data?: Prisma.ComplaintUncheckedUpdateInput;
  title: string;
  note?: string;
  /** What the customer reads. Never put staff names or notes in it. */
  publicText?: string;
  /** Also text the customer. Costs money once a provider is set up, so only for the big moments. */
  sms?: boolean;
  staff?: { where: Prisma.EmployeeWhereInput; notice: Omit<Notice, 'link'> };
}

/**
 * The only way a complaint changes. It locks the complaint, so two people cannot both act on the
 * same version, and writes the history and messages together with the change or not at all.
 */
export async function changeComplaint(
  id: number,
  actor: { id?: string; name: string },
  visible: Prisma.ComplaintWhereInput,
  decide: (c: FullComplaint, tx: Tx) => Promise<Change> | Change,
) {
  const texts: { to: string; body: string }[] = [];
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Complaint" WHERE id = ${id} FOR UPDATE`;
    const c = await tx.complaint.findFirst({ where: { AND: [{ id }, visible] }, include: full });
    if (!c) throw new HttpError(404, 'Complaint not found.');
    const change = await decide(c, tx);
    if (change.data) await tx.complaint.update({ where: { id }, data: change.data });
    await tx.complaintEvent.create({
      data: { complaintId: id, title: change.title, note: change.note?.trim() || null, actor: actor.name, actorId: actor.id, publicText: change.publicText },
    });
    if (change.staff)
      await notifyStaff(tx, change.staff.where, { ...change.staff.notice, link: `/complaints/${id}` }, actor.id);

    if (change.publicText) {
      // Everyone who reported the same problem hears about it
      for (const report of [c, ...c.duplicates]) {
        if (report.id !== id)
          await tx.complaintEvent.create({ data: { complaintId: report.id, title: change.title, actor: actor.name, actorId: actor.id, publicText: change.publicText } });
        if (report.customerId)
          await tx.customerNotification.create({
            data: { customerId: report.customerId, category: 'request', title: `Report ${referenceOf(report)}`, body: change.publicText, route: '/service/my-reports' },
          });
        if (change.sms && report.contactNumber)
          texts.push({ to: report.contactNumber, body: `Nkana Water, ${referenceOf(report)}: ${change.publicText}` });
      }
    }
  });
  for (const text of texts) await queueSms(text.to, text.body);
}
