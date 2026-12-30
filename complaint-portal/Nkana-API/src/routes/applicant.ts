import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { Router, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../config/db';
import { applicationReference, applicationTypes, changeApplication, MAX_DOCUMENTS, needsAccount, withDetails, type FullApplication } from '../lib/applications';
import { checkCode, issueCode } from '../lib/codes';
import { notifyStaff } from '../lib/complaints';
import { HttpError } from '../lib/http';
import { toE164 } from '../lib/phone';
import { saveDocument, uploadDocuments } from '../lib/photos';
import { queueSms } from '../lib/sms';
import { hashToken } from '../middleware/auth';

/** Water applications, for customers and for people who have no account yet. */
export const applicant = Router();
const SESSION_DAYS = 7;
const MAX_OPEN = 5;

const limit = (max: number) => {
  const message = 'Too many attempts. Please wait a few minutes.';
  return rateLimit({ windowMs: 15 * 60_000, limit: max, message: { message, error: message } });
};

/* ---------------------------- Confirming a phone number --------------------------- */
applicant.post('/code', limit(10), async (req, res) => {
  const phone = toE164(z.object({ phone: z.string().max(20) }).parse(req.body).phone);
  await issueCode(`phone:${phone}`, phone, 'application');
  res.json({ ok: true });
});
applicant.post('/verify', limit(20), async (req, res) => {
  const body = z.object({ phone: z.string().max(20), code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code.') }).parse(req.body);
  const phone = toE164(body.phone);
  await checkCode(`phone:${phone}`, phone, 'application', body.code);
  const token = randomBytes(32).toString('hex');
  await prisma.applicantSession.create({ data: { tokenHash: hashToken(token), phone, expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) } });
  res.json({ token });
});

/* ------------------------------------ Who is asking -------------------------------- */
interface Who { phone: string; accessId?: string; customer?: { id: string; accountNumber: string; branch: string } }
const known: RequestHandler = async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new HttpError(401, 'Please confirm your phone number.');
  const tokenHash = hashToken(token);
  const session = await prisma.customerSession.findUnique({ where: { tokenHash }, include: { access: { include: { customer: true } } } });
  if (session && session.expiresAt > new Date()) {
    const { access } = session;
    if (access.status !== 'active' || !access.customer.active) throw new HttpError(403, 'Your access to this account is not active.');
    if (access.role !== 'owner') throw new HttpError(403, 'Only the account owner can do this.');
    res.locals.who = { phone: access.phone, accessId: access.id, customer: access.customer } satisfies Who;
    return next();
  }
  const guest = await prisma.applicantSession.findUnique({ where: { tokenHash } });
  if (!guest || guest.expiresAt < new Date()) throw new HttpError(401, 'Please confirm your phone number again.');
  res.locals.who = { phone: guest.phone } satisfies Who;
  next();
};
applicant.use(known);
applicant.use(limit(120));

const mine = (who: Who): Prisma.ApplicationWhereInput => ({ OR: [{ verifiedPhone: who.phone }, ...(who.accessId ? [{ accessId: who.accessId }] : [])] });

/** No NRC number and no files, because phone numbers can be given to someone else later. */
const forApplicant = (a: FullApplication) => ({
  id: String(a.id), reference: applicationReference(a), type: a.type, address: a.address, status: a.status, submittedAt: a.submittedAt,
  visitDate: a.visitDate ?? undefined, documentCount: a.documents.length,
  updates: a.events.filter((e) => e.publicText).map((e) => ({ id: e.id, at: e.at, text: e.publicText })),
});

applicant.get('/', async (_req, res) => {
  const rows = await prisma.application.findMany({ where: mine(res.locals.who), include: withDetails, orderBy: { submittedAt: 'desc' }, take: 20 });
  res.json(rows.map(forApplicant));
});

applicant.post('/logout', async (req, res) => {
  await prisma.applicantSession.deleteMany({ where: { tokenHash: hashToken(req.headers.authorization!.slice(7)) } });
  res.json({ ok: true });
});

/* -------------------------------------- Applying ----------------------------------- */
const text = (min: number, max: number, message: string) => z.string().trim().min(min, message).max(max, message);
const body = z.object({
  applicationType: z.enum(applicationTypes),
  fullName: text(3, 100, 'Enter your full name.'),
  nrc: z.string().trim().regex(/^\d{6}\/\d{2}\/\d$/, 'Enter your NRC in the format 123456/10/1.'),
  phone: z.string().max(20),
  email: z.union([z.literal(''), z.string().trim().email().max(254)]).default(''),
  propertyAddress: text(8, 200, 'Enter the full property address.'),
  accountNumber: z.string().trim().toUpperCase().max(40).default(''),
});
const saveAll = async (files: Express.Multer.File[]) => {
  const saved: { name: string; file: string }[] = [];
  for (const f of files) saved.push({ name: Buffer.from(f.originalname, 'latin1').toString('utf8').replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 80) || 'Document', file: await saveDocument(f) });
  return saved;
};
const filesOf = (files: unknown) => (files ?? []) as Express.Multer.File[];

applicant.post('/', uploadDocuments.array('documents', 3), async (req, res) => {
  const who: Who = res.locals.who;
  const key = req.get('x-report-key');
  if (key && !/^[\w-]{8,64}$/.test(key)) throw new HttpError(400, 'Invalid key.');
  const clientKey = key ? `application:${who.phone}:${key}` : null;
  const answer = (a: { id: number; submittedAt: Date }) => res.json({ reference: applicationReference(a), submittedAt: a.submittedAt });
  const already = () => (clientKey ? prisma.application.findUnique({ where: { clientKey } }) : null);
  // The phone may not have heard our first answer
  const sent = await already();
  if (sent) return void answer(sent);

  const b = body.parse(req.body);
  const accountNumber = needsAccount(b.applicationType) ? who.customer?.accountNumber ?? b.accountNumber : null;
  if (accountNumber === '') throw new HttpError(400, 'Enter the account number of the property.');
  const phone = toE164(b.phone);
  if (filesOf(req.files).length === 0) throw new HttpError(400, 'Add at least one document, for example a copy of your NRC.');
  const open = await prisma.application.count({ where: { AND: [mine(who), { status: { notIn: ['Completed', 'Declined'] } }] } });
  if (open >= MAX_OPEN) throw new HttpError(429, 'You already have several open applications. Please wait for an answer on those first.');
  const documents = await saveAll(filesOf(req.files));

  try {
    const saved = await prisma.$transaction(async (tx) => {
      const a = await tx.application.create({
        data: {
          type: b.applicationType, fullName: b.fullName, nrc: b.nrc, phone, email: b.email, address: b.propertyAddress, accountNumber,
          // A new connection can be anywhere, so only an existing property has a known branch
          branch: accountNumber ? who.customer?.branch : null,
          verifiedPhone: who.phone, accessId: who.accessId, customerId: who.customer?.id, clientKey, documents: { create: documents },
          events: { create: { title: 'Application received', note: 'Sent from the customer app.', actor: 'Applicant', publicText: 'We received your application. We will check your documents.' } },
        },
      });
      await notifyStaff(tx, { OR: [{ role: { in: ['CUSTOMER_SERVICE', 'DEPARTMENT_SUPERVISOR'] } }, ...(a.branch ? [{ role: 'BRANCH_MANAGER' as const, branch: a.branch }] : [])] },
        { type: 'unassigned', title: 'New water application', message: `${applicationReference(a)}: ${a.type}, ${a.fullName}.`, link: `/applications/${a.id}` });
      return a;
    });
    await queueSms(phone, `Nkana Water: we received your application. Your reference is ${applicationReference(saved)}.`);
    answer(saved);
  } catch (error) {
    const twin = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' ? await already() : null;
    if (!twin) throw error;
    answer(twin);
  }
});

applicant.post('/:id/documents', uploadDocuments.array('documents', 3), async (req, res) => {
  const id = /^\d{1,9}$/.test(String(req.params.id)) ? Number(req.params.id) : 0;
  const where = mine(res.locals.who);
  const files = filesOf(req.files);
  if (files.length === 0) throw new HttpError(400, 'Add at least one document.');
  const check = (a: { status: string; documents: unknown[] }) => {
    if (a.status !== 'Documents needed') throw new HttpError(409, 'We are not waiting for documents on this application.');
    if (a.documents.length + files.length > MAX_DOCUMENTS) throw new HttpError(400, 'There are too many documents. Please visit an Nkana Water office.');
  };
  // Look first, so files are only saved for an application that wants them
  const before = await prisma.application.findFirst({ where: { AND: [{ id }, where] }, include: { documents: true } });
  if (!before) throw new HttpError(404, 'Application not found.');
  check(before);
  const documents = await saveAll(files);
  const row = await changeApplication(id, { name: 'Applicant' }, where, (a) => {
    check(a);
    return {
      data: { status: 'Being checked' },
      documents,
      title: `Applicant sent ${documents.length === 1 ? 'a document' : `${documents.length} documents`}`,
      publicText: 'We received your documents and will check them.',
      staff: {
        where: { OR: [{ role: { in: ['CUSTOMER_SERVICE', 'DEPARTMENT_SUPERVISOR'] } }, ...(a.branch ? [{ role: 'BRANCH_MANAGER' as const, branch: a.branch }] : [])] },
        title: 'Documents received', message: `${applicationReference(a)}: ${a.fullName} sent the documents you asked for.`,
      },
    };
  });
  res.json(forApplicant(row));
});
