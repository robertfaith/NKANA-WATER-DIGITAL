import { Router } from 'express';
import { z } from 'zod';
import { audit, prisma } from '../config/db';
import { applicationReference, applicationsFor, changeApplication, withDetails, type FullApplication } from '../lib/applications';
import { approvers, type StaffUser } from '../lib/complaints';
import { dayText } from '../lib/delays';
import { HttpError } from '../lib/http';
import { sendDocument } from '../lib/photos';
import { getSettings } from '../lib/settings';
import { requireRole } from '../middleware/auth';

/** Staff side of water applications. NRC numbers are only sent when one application is opened. */
export const applications = Router();
const handlers = requireRole('SYSTEM_ADMIN', 'CUSTOMER_SERVICE', 'DEPARTMENT_SUPERVISOR', 'BRANCH_MANAGER');
applications.use(requireRole('SYSTEM_ADMIN', 'CUSTOMER_SERVICE', 'DEPARTMENT_SUPERVISOR', 'BRANCH_MANAGER', 'MANAGEMENT'));

const row = (a: Pick<FullApplication, 'id' | 'submittedAt' | 'updatedAt' | 'type' | 'fullName' | 'address' | 'status' | 'branch' | 'visitDate'>) => ({
  id: String(a.id), reference: applicationReference(a), type: a.type, fullName: a.fullName, address: a.address, status: a.status,
  branch: a.branch ?? undefined, visitDate: a.visitDate ?? undefined, submittedAt: a.submittedAt, updatedAt: a.updatedAt,
});
const details = (a: FullApplication) => ({
  ...row(a), nrc: a.nrc, phone: a.phone, email: a.email, accountNumber: a.accountNumber ?? undefined,
  // A customer who was signed in proved the account. A number that was only typed proves nothing.
  accountChecked: a.accountNumber !== null && a.accountNumber === a.customer?.accountNumber,
  existingCustomer: a.customer?.accountNumber,
  documents: a.documents.map((d) => ({ id: d.id, name: d.name, at: d.createdAt, pdf: d.file.endsWith('.pdf') })),
  history: a.events.map((e) => ({ id: e.id, at: e.at, title: e.title, note: e.note ?? undefined, actor: e.actor })),
});
const idOf = (value: unknown) => (/^\d{1,9}$/.test(String(value)) ? Number(value) : 0);

applications.get('/', async (_req, res) => {
  const [rows, { branches }] = await Promise.all([
    prisma.application.findMany({ where: applicationsFor(res.locals.user), orderBy: { submittedAt: 'desc' }, take: 1000 }),
    getSettings(),
  ]);
  res.json({ applications: rows.map(row), branches });
});
applications.get('/:id', async (req, res) => {
  const found = await prisma.application.findFirst({ where: { AND: [{ id: idOf(req.params.id) }, applicationsFor(res.locals.user)] }, include: withDetails });
  if (!found) throw new HttpError(404, 'Application not found.');
  res.set('Cache-Control', 'no-store').json(details(found));
});
applications.get('/:id/documents/:documentId', async (req, res) => {
  const user: StaffUser = res.locals.user;
  const document = await prisma.applicationDocument.findFirst({
    where: { id: String(req.params.documentId), applicationId: idOf(req.params.id), application: applicationsFor(user) },
    include: { application: true },
  });
  if (!document) throw new HttpError(404, 'Document not found.');
  const reference = applicationReference(document.application);
  await audit(req, 'DOCUMENT_OPENED', user.id, `${reference}: ${document.name}`);
  sendDocument(res, document.file, `${reference}-${document.id.slice(0, 4)}.pdf`);
});

const message = z.string().trim().max(300).default('');
const action = z.discriminatedUnion('action', [
  z.object({ action: z.literal('check') }),
  z.object({ action: z.literal('documents'), message }),
  z.object({ action: z.literal('visit'), message, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose the date of the visit.') }),
  z.object({ action: z.literal('approve'), message }),
  z.object({ action: z.literal('decline'), message }),
  z.object({ action: z.literal('complete'), message }),
  z.object({ action: z.literal('branch'), branch: z.string() }),
  z.object({ action: z.literal('note'), message }),
]);
/** Which steps are allowed from each status. The portal shows the same ones. */
const from: Record<string, string[]> = {
  check: ['Received', 'Documents needed'],
  documents: ['Received', 'Being checked', 'Site visit'],
  visit: ['Being checked', 'Site visit'],
  approve: ['Being checked', 'Site visit'],
  decline: ['Received', 'Being checked', 'Documents needed', 'Site visit'],
  complete: ['Approved'],
  branch: ['Received', 'Being checked', 'Documents needed', 'Site visit', 'Approved'],
};
const longDate = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

applications.post('/:id/action', handlers, async (req, res) => {
  const user: StaffUser = res.locals.user;
  const b = action.parse(req.body);
  if ((b.action === 'approve' || b.action === 'decline') && !approvers.includes(user.role)) throw new HttpError(403, 'A supervisor or manager must decide this.');
  if (b.action === 'documents' && b.message.length < 5) throw new HttpError(400, 'Say which documents are missing.');
  if (b.action === 'decline' && b.message.length < 10) throw new HttpError(400, 'Give the applicant a clear reason.');
  if (b.action === 'note' && b.message.length < 3) throw new HttpError(400, 'Write the note first.');
  if (b.action === 'visit' && (Number.isNaN(Date.parse(b.date)) || b.date < dayText(Date.now()))) throw new HttpError(400, 'Choose today or a later date.');
  if (b.action === 'branch' && !(await getSettings()).branches.includes(b.branch)) throw new HttpError(400, 'Choose a branch from the list.');

  const updated = await changeApplication(idOf(req.params.id), user, applicationsFor(user), (a) => {
    if (b.action !== 'note' && !from[b.action].includes(a.status)) throw new HttpError(409, `This application is now "${a.status}". Look at it again before you continue.`);
    const and = 'message' in b && b.message ? ` ${b.message}` : '';
    switch (b.action) {
      case 'check': return { data: { status: 'Being checked' }, title: 'Started checking', publicText: 'We are checking your application.' };
      case 'documents': return { data: { status: 'Documents needed', visitDate: null }, title: 'Asked for documents', note: b.message, publicText: `We need more documents from you: ${b.message}` };
      case 'visit': return { data: { status: 'Site visit', visitDate: b.date }, title: `Site visit on ${longDate(b.date)}`, note: b.message, publicText: `Our team will visit the property on ${longDate(b.date)}.${and}` };
      case 'approve': return { data: { status: 'Approved' }, title: 'Approved', note: b.message, publicText: `Your application is approved.${and}` };
      case 'decline': return { data: { status: 'Declined' }, title: 'Declined', note: b.message, publicText: `We could not approve your application. ${b.message}` };
      case 'complete': return { data: { status: 'Completed' }, title: 'Work completed', note: b.message, publicText: `The work is done.${and}` };
      case 'note': return { title: 'Note', note: b.message };
      case 'branch': return {
        data: { branch: b.branch }, title: `Sent to ${b.branch}`,
        staff: { where: { role: 'BRANCH_MANAGER', branch: b.branch }, title: 'Water application for your branch', message: `${applicationReference(a)}: ${a.type}, ${a.fullName}.` },
      };
    }
  });
  await audit(req, `APPLICATION_${b.action.toUpperCase()}`, user.id, applicationReference(updated));
  res.json(details(updated));
});
