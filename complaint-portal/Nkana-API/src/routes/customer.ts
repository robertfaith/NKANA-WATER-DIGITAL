import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { Router, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../config/db';
import { config } from '../config/env';
import { changeComplaint, full, notifyStaff, referenceOf, supervisorsOf } from '../lib/complaints';
import { checkCode, issueCode } from '../lib/codes';
import { branchAt } from '../lib/gis';
import { addFromGis, latest } from '../lib/gisCustomers';
import { HttpError } from '../lib/http';
import { localDigits, maskPhone, toE164 } from '../lib/phone';
import { savePhoto, sendPhoto, upload } from '../lib/photos';
import { getSettings } from '../lib/settings';
import { queueSms } from '../lib/sms';
import { hashToken } from '../middleware/auth';
import { applicant } from './applicant';

/** Everything the customer mobile app uses. Every query is limited to the account in the session. */
export const customer = Router();

/* ------------------------------------ Login ------------------------------------- */
const limit = (max: number) =>
  rateLimit({ windowMs: 15 * 60_000, limit: max, message: { message: 'Too many attempts. Please wait a few minutes.', error: 'Too many attempts. Please wait a few minutes.' } });

const savedAccount = (value: string) =>
  prisma.customer.findFirst({
    where: { active: true, OR: [{ accountNumber: value.trim().toUpperCase() }, { meterNumber: value.trim().toUpperCase() }] },
    include: { access: { where: { role: 'owner', status: 'active' } } },
  });
/** First the accounts already in the app, then the company's own records. */
const findAccount = async (value: string) => {
  const saved = await savedAccount(value);
  if (saved) return saved;
  const added = await addFromGis(value);
  return added && savedAccount(added.accountNumber);
};
const codeBody = z.object({
  accountNumber: z.string().trim().min(1).max(40),
  method: z.enum(['registered', 'update', 'tenant']),
  phone: z.string().max(20).optional(),
});
/** Which number gets the code. For "registered" the server decides, never the caller. */
async function target(body: z.infer<typeof codeBody>) {
  const account = await findAccount(body.accountNumber);
  if (!account) throw new HttpError(404, 'We could not find that account.');
  if (body.method !== 'registered') return { account, phone: toE164(body.phone ?? '') };
  if (!account.access[0]) throw new HttpError(400, 'No mobile number is registered on this account.');
  return { account, phone: account.access[0].phone };
}

customer.post('/auth/lookup', limit(30), async (req, res) => {
  const { meterOrAccount } = z.object({ meterOrAccount: z.string().trim().min(1).max(40) }).parse(req.body);
  const account = await findAccount(meterOrAccount);
  if (!account) throw new HttpError(404, 'We could not find that account.');
  res.json({ accountNumber: account.accountNumber, maskedPhone: account.access[0] ? maskPhone(account.access[0].phone) : null });
});
customer.post('/auth/otp/request', limit(10), async (req, res) => {
  const body = codeBody.parse(req.body);
  const { account, phone } = await target(body);
  await issueCode(account.id, phone, body.method);
  res.json({ ok: true });
});
customer.post('/auth/otp/verify', limit(20), async (req, res) => {
  const body = codeBody.extend({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code.') }).parse(req.body);
  const { account, phone } = await target(body);
  await checkCode(account.id, phone, body.method, body.code);

  const key = { customerId_phone: { customerId: account.id, phone } };
  const existing = await prisma.customerAccess.findUnique({ where: key });
  if (existing?.status === 'active') {
    const token = randomBytes(32).toString('hex');
    await prisma.customerSession.create({
      data: { tokenHash: hashToken(token), accessId: existing.id, expiresAt: new Date(Date.now() + config.CUSTOMER_SESSION_DAYS * 86_400_000) },
    });
    return void res.json({ status: 'approved', token });
  }
  if (existing?.status === 'revoked') throw new HttpError(403, 'This number may not open the account. Please contact Nkana Water.');
  // A new number never opens an account by itself: knowing an account number does not prove who you are
  await prisma.$transaction(async (tx) => {
    await tx.customerAccess.upsert({ where: key, update: {}, create: { customerId: account.id, phone, role: body.method === 'tenant' ? 'tenant' : 'owner' } });
    if (!existing)
      await notifyStaff(tx, { OR: [{ role: 'CUSTOMER_SERVICE' }, { role: 'BRANCH_MANAGER', branch: account.branch }] },
        { type: 'unassigned', title: 'App access request', message: `Someone asked to open account ${account.accountNumber} in the app.`, link: '/access-requests' });
  });
  res.json({ status: 'pending' });
});

/* ----------------------------------- Session ----------------------------------- */
interface Ctx { customerId: string; accessId: string; phone: string; role: string; tokenHash: string }
const signedIn: RequestHandler = async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  const session = token
    ? await prisma.customerSession.findUnique({ where: { tokenHash: hashToken(token) }, include: { access: { include: { customer: true } } } })
    : null;
  if (!session || session.expiresAt < new Date()) throw new HttpError(401, 'Please sign in.');
  if (session.access.status !== 'active' || !session.access.customer.active) throw new HttpError(403, 'Your access to this account is not active.');
  const { customerId, id, phone, role } = session.access;
  res.locals.customer = { customerId, accessId: id, phone, role, tokenHash: session.tokenHash } satisfies Ctx;
  next();
};
const ownerOnly: RequestHandler = (_req, res, next) => {
  if ((res.locals.customer as Ctx).role !== 'owner') throw new HttpError(403, 'Only the account owner can do this.');
  next();
};
// Also for people without an account, so it checks who is asking by itself
customer.use('/applications', applicant);
customer.use(signedIn);
customer.use(rateLimit({ windowMs: 15 * 60_000, limit: 300, keyGenerator: (_req, res) => (res.locals.customer as Ctx).accessId, message: { message: 'Too many requests. Please wait a few minutes.' } }));

const account = (ctx: Ctx) => prisma.customer.findUniqueOrThrow({ where: { id: ctx.customerId } });
async function profile(ctx: Ctx) {
  const [c, { tariff }] = await Promise.all([account(ctx), getSettings()]);
  return {
    fullName: c.name, phone: localDigits(ctx.phone), email: c.email, address: c.address, accountNumber: c.accountNumber,
    meterNumber: c.meterNumber ?? '', accountType: 'postpaid', role: ctx.role, waterCreditM3: 0, tariffPerM3: tariff,
  };
}

customer.get('/auth/me', async (_req, res) => {
  const ctx: Ctx = res.locals.customer;
  const c = await account(ctx);
  res.json({ userId: ctx.accessId, phone: ctx.phone, accountNumber: c.accountNumber, customerName: c.name, role: ctx.role });
});
customer.post('/auth/logout', async (_req, res) => {
  await prisma.customerSession.deleteMany({ where: { tokenHash: (res.locals.customer as Ctx).tokenHash } });
  res.json({ ok: true });
});

/* ----------------------------------- Account ----------------------------------- */
customer.get('/account/profile', async (_req, res) => void res.json(await profile(res.locals.customer)));
customer.post('/account/profile', ownerOnly, async (req, res) => {
  const ctx: Ctx = res.locals.customer;
  const data = z.object({ email: z.union([z.literal(''), z.string().trim().email().max(254)]), address: z.string().trim().min(5).max(200) }).parse(req.body);
  await prisma.customer.update({ where: { id: ctx.customerId }, data });
  res.json(await profile(ctx));
});
customer.post('/account/profile/phone/otp', ownerOnly, async (req, res) => {
  const { phone } = z.object({ phone: z.string().max(20) }).parse(req.body);
  await issueCode((res.locals.customer as Ctx).customerId, toE164(phone), 'change-phone');
  res.json({ ok: true });
});
customer.post('/account/profile/phone/verify', ownerOnly, async (req, res) => {
  const ctx: Ctx = res.locals.customer;
  const body = z.object({ phone: z.string().max(20), code: z.string().regex(/^\d{6}$/) }).parse(req.body);
  const phone = toE164(body.phone);
  await checkCode(ctx.customerId, phone, 'change-phone', body.code);
  const clash = await prisma.customerAccess.findUnique({ where: { customerId_phone: { customerId: ctx.customerId, phone } } });
  if (clash && clash.id !== ctx.accessId) throw new HttpError(409, 'That number is already linked to this account.');
  await prisma.customerAccess.update({ where: { id: ctx.accessId }, data: { phone } });
  res.json(await profile({ ...ctx, phone }));
});

const outagesFor = async (ctx: Ctx) => {
  const { branch } = await account(ctx);
  return prisma.outage.findMany({ where: { cancelledAt: null, endsAt: { gt: new Date() }, OR: [{ branch: null }, { branch }] }, orderBy: { startsAt: 'asc' }, take: 5 });
};
const when = (date: Date) => date.toLocaleString('en-GB', { timeZone: 'Africa/Lusaka', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const monthOf = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
customer.get('/account/dashboard', async (_req, res) => {
  const ctx: Ctx = res.locals.customer;
  const [c, outages] = await Promise.all([account(ctx), outagesFor(ctx)]);
  const now = await latest(c);
  const used = now?.consumption ?? -1;
  res.json({
    user: { fullName: c.name, phone: maskPhone(ctx.phone) },
    account: { accountNumber: c.accountNumber, customerName: c.name, meterNumber: now?.meterNumber ?? c.meterNumber ?? undefined, address: c.address, status: 'active' },
    balance: { amount: now?.balance ?? Number(c.balance), currency: 'ZMW' },
    // The company's map server has the newest reading only. A negative one is a mistake for staff, not for the customer.
    usage: now?.readingDate && used >= 0 ? [{ month: monthOf(now.readingDate), units: used }] : [],
    transactions: [],
    announcements: outages.map((o) => ({ id: o.id, title: o.title, body: `${o.area}: ${o.reason} From ${when(o.startsAt)} to ${when(o.endsAt)}.`, date: o.createdAt })),
  });
});
// The company's billing system is not connected yet, so there is honestly nothing to list
customer.get(['/account/bills', '/account/transactions'], (_req, res) => void res.json([]));
const notYet = (what: string): RequestHandler => () => {
  throw new HttpError(501, `${what} not available in the app yet. Please contact Nkana Water.`);
};
customer.get('/account/consumption', notYet('Water usage is'));
customer.post('/payments', notYet('Online payments are'));

/* -------------------------------- Notifications -------------------------------- */
customer.get('/notifications', async (_req, res) => {
  const { customerId }: Ctx = res.locals.customer;
  const rows = await prisma.customerNotification.findMany({ where: { customerId, hidden: false }, orderBy: { createdAt: 'desc' }, take: 100 });
  res.json(rows.map((n) => ({
    id: n.id, category: n.category, title: n.title, body: n.body, createdAt: n.createdAt, read: n.read,
    action: n.route ? { label: n.route.includes('application') ? 'See my application' : 'See my reports', route: n.route } : undefined,
  })));
});
const setNotice = (data: Prisma.CustomerNotificationUpdateManyMutationInput): RequestHandler => async (req, res) => {
  await prisma.customerNotification.updateMany({ where: { customerId: (res.locals.customer as Ctx).customerId, ...(req.params.id && { id: String(req.params.id) }) }, data });
  res.json({ ok: true });
};
customer.post('/notifications/read-all', setNotice({ read: true }));
customer.post('/notifications/preferences', (_req, res) => void res.json({ ok: true })); // kept on the phone
customer.post('/notifications/:id/read', setNotice({ read: true }));
customer.post('/notifications/:id/delete', setNotice({ hidden: true }));
customer.post('/notifications/:id/restore', setNotice({ hidden: false }));

/* ----------------------------- Complaints and reports --------------------------- */
const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const gps = {
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  accuracyMetres: z.coerce.number().positive().max(50, 'Your location is not exact enough yet. Stand in the open and try again.'),
};
const base = { description: text(10, 600), contactNumber: z.string().max(20) };

const categories: Record<string, { category: string; priority: string; topic?: string }> = {
  'Billing and payments': { category: 'Billing', priority: 'Medium' },
  'No water supply': { category: 'Water Supply', priority: 'High' },
  'Low water pressure': { category: 'Water Supply', priority: 'Medium' },
  'Water quality (colour, taste or smell)': { category: 'Water Supply', priority: 'High' },
  'Meter problem': { category: 'Meter Issues', priority: 'Medium', topic: 'Meter reading' },
  'Sewer or drainage problem': { category: 'Other', priority: 'High' },
  'Customer service': { category: 'Other', priority: 'Low' },
  Other: { category: 'Other', priority: 'Low' },
};
const leakTypes = ['Burst main pipe', 'Leaking pipe on the street', 'Leaking meter or meter box', 'Leaking valve or hydrant', 'Sewer overflow', 'Other'] as const;
const sewerTypes = ['Blocked sewer line', 'Sewage overflowing from a manhole', 'Burst or broken sewer pipe', 'Broken or missing manhole cover', 'Bad smell from the sewer', 'Other'] as const;

type NewReport = Pick<Prisma.ComplaintUncheckedCreateInput, 'kind' | 'category' | 'topic' | 'subject' | 'description' | 'priority' | 'contactNumber' | 'landmark' | 'latitude' | 'longitude' | 'accuracy' | 'overflowing'>;

const submit = (photoNeeded: boolean, read: (body: unknown) => NewReport): RequestHandler[] => [
  upload.single('photo'),
  async (req, res) => {
    const ctx: Ctx = res.locals.customer;
    const clientKey = req.get('x-report-key');
    if (clientKey && !/^[\w-]{8,64}$/.test(clientKey)) throw new HttpError(400, 'Invalid report key.');
    const answer = (c: { id: number; receivedAt: Date }) => res.json({ reference: referenceOf(c), submittedAt: c.receivedAt });
    const already = () => prisma.complaint.findFirst({ where: { clientKey: `${ctx.customerId}:${clientKey}` } });
    // The phone may not have heard our first answer. Give it again instead of saving a second report.
    const sent = clientKey ? await already() : null;
    if (sent) return void answer(sent);

    const data = read(req.body);
    if (photoNeeded && !req.file) throw new HttpError(400, 'Add a photo of the problem.');
    const contactNumber = toE164(data.contactNumber ?? '');
    const file = req.file ? await savePhoto(req.file) : null;
    // A leak belongs to the branch where it is, not where the customer lives
    const place = data.latitude && data.longitude ? await branchAt(data.longitude, data.latitude) : null;
    const branch = place ?? (await account(ctx)).branch;
    try {
      const saved = await prisma.$transaction(async (tx) => {
        const c = await tx.complaint.create({
          data: {
            ...data, contactNumber, branch, customerId: ctx.customerId, clientKey: clientKey ? `${ctx.customerId}:${clientKey}` : null,
            events: { create: { title: 'Complaint received', note: 'Sent from the customer app.', actor: 'Customer', publicText: 'We received your report.' } },
            ...(file && { photos: { create: { stage: 'REPORT', file } } }),
          },
        });
        await notifyStaff(tx, { OR: [{ role: 'CUSTOMER_SERVICE' }, supervisorsOf(branch)] },
          { type: 'unassigned', title: data.priority === 'Critical' ? 'Critical report' : 'New report', message: `${referenceOf(c)}: ${data.subject}, ${branch}. Needs assigning.`, link: `/complaints/${c.id}` });
        return c;
      });
      await queueSms(contactNumber, `Nkana Water: we received your report. Your reference is ${referenceOf(saved)}.`);
      answer(saved);
    } catch (error) {
      const twin = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' ? await already() : null;
      if (!twin) throw error;
      answer(twin);
    }
  },
];

customer.post('/complaints', ...submit(false, (body) => {
  const b = z.object({ ...base, category: z.string(), subject: text(5, 80), description: text(20, 600) }).parse(body);
  const match = categories[b.category];
  if (!match) throw new HttpError(400, 'Choose a complaint category.');
  return { kind: 'COMPLAINT', ...match, subject: b.subject, description: b.description, contactNumber: b.contactNumber };
}));
customer.post('/leak-reports', ...submit(true, (body) => {
  const b = z.object({ ...base, ...gps, leakType: z.enum(leakTypes), location: text(5, 120) }).parse(body);
  const sewage = b.leakType === 'Sewer overflow';
  return {
    kind: sewage ? 'SEWER' : 'LEAK', category: sewage ? 'Other' : 'Leakage', subject: b.leakType, description: b.description, landmark: b.location,
    priority: sewage || b.leakType === 'Burst main pipe' ? 'Critical' : b.leakType === 'Leaking pipe on the street' ? 'High' : 'Medium',
    contactNumber: b.contactNumber, latitude: b.latitude, longitude: b.longitude, accuracy: b.accuracyMetres, overflowing: sewage,
  };
}));
customer.post('/sewer-reports', ...submit(true, (body) => {
  const b = z.object({ ...base, ...gps, problemType: z.enum(sewerTypes), location: text(5, 120), overflowing: z.enum(['true', 'false']) }).parse(body);
  const overflowing = b.overflowing === 'true';
  return {
    kind: 'SEWER', category: 'Other', subject: b.problemType, description: b.description, landmark: b.location,
    priority: overflowing || b.problemType === 'Broken or missing manhole cover' ? 'Critical' : 'High',
    contactNumber: b.contactNumber, latitude: b.latitude, longitude: b.longitude, accuracy: b.accuracyMetres, overflowing,
  };
}));

const CONFIRM_DAYS = 14;
const mine = (ctx: Ctx, id: unknown) => {
  if (!/^\d{1,9}$/.test(String(id))) throw new HttpError(404, 'Report not found.');
  return { id: Number(id), customerId: ctx.customerId };
};
customer.get('/complaints', async (_req, res) => {
  const { customerId }: Ctx = res.locals.customer;
  const rows = await prisma.complaint.findMany({ where: { customerId }, include: { ...full, parent: { include: { photos: true } } }, orderBy: { receivedAt: 'desc' }, take: 50 });
  res.json(rows.map((c) => {
    const main = c.parent ?? c;
    const status = c.status === 'Resolved' ? (c.confirmedAt ? 'Closed' : 'Fixed') : main.status === 'In Progress' ? 'Being worked on' : main.assignedToId ? 'Assigned' : 'Received';
    const repair = (c.parent?.photos ?? c.photos).filter((p) => p.stage !== 'REPORT');
    return {
      id: String(c.id), reference: referenceOf(c), kind: c.kind, subject: c.subject, description: c.description, status, submittedAt: c.receivedAt,
      photos: [...c.photos.filter((p) => p.stage === 'REPORT'), ...(c.status === 'Resolved' ? repair : [])].map((p) => ({ id: p.id, stage: p.stage })),
      updates: c.events.filter((e) => e.publicText).map((e) => ({ id: e.id, at: e.at, text: e.publicText })),
      canConfirm: c.status === 'Resolved' && !c.confirmedAt && c.resolvedAt !== null && Date.now() - c.resolvedAt.getTime() < CONFIRM_DAYS * 86_400_000,
    };
  }));
});
customer.get('/complaints/:id/photos/:photoId', async (req, res) => {
  const own = await prisma.complaint.findFirst({ where: mine(res.locals.customer, req.params.id) });
  if (!own) throw new HttpError(404, 'Photo not found.');
  const photo = await prisma.complaintPhoto.findFirst({
    // From a joined report, only the repair photos: other customers' own pictures stay private
    where: { id: String(req.params.photoId), OR: [{ complaintId: own.id }, ...(own.parentId ? [{ complaintId: own.parentId, stage: { not: 'REPORT' } }] : [])] },
  });
  if (!photo) throw new HttpError(404, 'Photo not found.');
  sendPhoto(res, photo.file);
});
customer.post('/complaints/:id/confirm', async (req, res) => {
  const ctx: Ctx = res.locals.customer;
  const { fixed, comment } = z.object({ fixed: z.boolean(), comment: z.string().trim().max(300).default('') }).parse(req.body);
  if (!fixed && comment.length < 5) throw new HttpError(400, 'Tell us what is still wrong.');
  const own = await prisma.complaint.findFirst({ where: mine(ctx, req.params.id) });
  if (!own) throw new HttpError(404, 'Report not found.');
  const asked = (c: { status: string; confirmedAt: Date | null; resolvedAt: Date | null }) => {
    if (c.status !== 'Resolved' || c.confirmedAt) throw new HttpError(409, 'This report is not waiting for your answer.');
    if (!c.resolvedAt || Date.now() - c.resolvedAt.getTime() > CONFIRM_DAYS * 86_400_000) throw new HttpError(409, 'This was closed some time ago. Please send a new report.');
  };
  asked(own);
  const actor = { name: 'Customer' };
  if (fixed) {
    await changeComplaint(own.id, actor, {}, (c) => {
      asked(c);
      return { data: { confirmedAt: new Date() }, title: 'Customer confirmed it is fixed', note: comment };
    });
  } else {
    // For a joined report, the shared job is opened again for everyone
    await changeComplaint(own.parentId ?? own.id, actor, {}, async (c, tx) => {
      if (c.status !== 'Resolved') throw new HttpError(409, 'This report was already opened again.');
      const again = { status: 'Escalated', resolvedAt: null, confirmedAt: null, reopenedAt: new Date(), escalationLevel: 0 };
      await tx.complaint.updateMany({ where: { parentId: c.id }, data: again });
      return {
        data: { ...again, reopenedCount: { increment: 1 } },
        title: 'Opened again by the customer',
        note: comment,
        publicText: 'You told us it is not fixed, so we opened your report again.',
        staff: { where: { OR: [supervisorsOf(c.branch), { id: c.assignedToId ?? '' }] }, notice: { type: 'escalated', title: 'Customer says it is not fixed', message: `${referenceOf(c)}: ${comment}` } },
      };
    });
  }
  res.json({ ok: true });
});
