import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Employee } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { audit, prisma } from '../config/db';
import { applicationsFor } from '../lib/applications';
import { full, toPortal, visibleTo, type StaffUser } from '../lib/complaints';
import { findAccount, NO_BRANCH } from '../lib/gis';
import { HttpError } from '../lib/http';
import { hashPassword, temporaryPassword, TEMPORARY_DAYS } from '../lib/passwords';
import { getSettings, saveSetting } from '../lib/settings';
import { queueSms } from '../lib/sms';
import { authenticate, requireRole } from '../middleware/auth';
import { applications } from './applications';
import { complaints } from './complaints';
import { directions } from './directions';
import { gis } from './gis';

/** Everything the staff portal uses. Customers have their own sign-in and can reach none of it. */
export const portal = Router();
portal.use(authenticate);
portal.use('/complaints', complaints);
portal.use('/applications', applications);
portal.use('/gis', gis);
portal.use('/directions', directions);

const YEAR = 366 * 86_400_000;
const staffRow = (e: Employee) => ({
  id: e.id, name: e.name, email: e.email, active: e.active, branch: e.branch ?? undefined, canSignIn: e.staffId !== null, staffId: e.staffId ?? undefined,
  loginRole: e.role === 'ADMIN' ? 'SYSTEM_ADMIN' : e.role,
  role: e.jobTitle ?? titles[e.role], department: e.department ?? departments[e.role],
});
const titles: Record<Employee['role'], string> = {
  ADMIN: 'System Administrator', SYSTEM_ADMIN: 'System Administrator', CUSTOMER_SERVICE: 'Customer Care Officer',
  DEPARTMENT_SUPERVISOR: 'Department Supervisor', BRANCH_MANAGER: 'Branch Manager', TECHNICAL_OFFICER: 'Technical Officer',
  BILLING_OFFICER: 'Billing Officer', MANAGEMENT: 'Management',
};
const departments: Record<Employee['role'], string> = {
  ADMIN: 'Other Departments', SYSTEM_ADMIN: 'Other Departments', CUSTOMER_SERVICE: 'Customer Care',
  DEPARTMENT_SUPERVISOR: 'Technical Operations', BRANCH_MANAGER: 'Other Departments', TECHNICAL_OFFICER: 'Technical Operations',
  BILLING_OFFICER: 'Billing', MANAGEMENT: 'Other Departments',
};
const day = (date: Date) => new Date(date.getTime() - YEAR);

/** One request with everything the open page needs. The portal asks for it again every 30 seconds. */
portal.get('/sync', async (_req, res) => {
  const user: StaffUser = res.locals.user;
  const [list, staff, notifications, settings, outages, requests, newApplications] = await Promise.all([
    prisma.complaint.findMany({
      where: { AND: [visibleTo(user), { parentId: null }, { OR: [{ status: { not: 'Resolved' } }, { receivedAt: { gt: day(new Date()) } }] }] },
      include: full,
      orderBy: { receivedAt: 'desc' },
    }),
    prisma.employee.findMany({ orderBy: { name: 'asc' } }),
    prisma.staffNotification.findMany({ where: { employeeId: user.id }, orderBy: { at: 'desc' }, take: 100 }),
    getSettings(),
    prisma.outage.findMany({ where: { endsAt: { gt: new Date(Date.now() - 30 * 86_400_000) } }, orderBy: { startsAt: 'desc' } }),
    prisma.customerAccess.count({ where: { status: 'pending', ...(user.role === 'BRANCH_MANAGER' && { customer: { branch: user.branch ?? '' } }) } }),
    prisma.application.count({ where: { AND: [applicationsFor(user), { status: 'Received' }] } }),
  ]);
  const customers = new Map(list.flatMap((c) => (c.customer ? [[c.customer.id, c.customer] as const] : [])));
  res.json({
    complaints: list.map(toPortal),
    staff: staff.map(staffRow),
    notifications: notifications.map(({ employeeId: _omit, ...n }) => ({ ...n, link: n.link ?? undefined })),
    customers: [...customers.values()].map((c) => ({ accountNumber: c.accountNumber, name: c.name, address: c.address, phone: list.find((x) => x.customerId === c.id)?.contactNumber ?? 'Not recorded' })),
    // Places outside every branch still have to be found in the lists
    settings: { ...settings, branches: list.some((c) => c.branch === NO_BRANCH) ? [...settings.branches, NO_BRANCH] : settings.branches },
    outages,
    accessRequests: requests,
    newApplications,
  });
});

/* ---------------------------------- Notifications ---------------------------------- */
portal.post('/notifications/read', async (req, res) => {
  const { id, read } = z.object({ id: z.string().optional(), read: z.boolean().default(true) }).parse(req.body);
  await prisma.staffNotification.updateMany({ where: { employeeId: res.locals.user.id, ...(id && { id }) }, data: { read } });
  res.status(204).end();
});
portal.delete('/notifications/:id', async (req, res) => {
  await prisma.staffNotification.deleteMany({ where: { id: req.params.id, employeeId: res.locals.user.id } });
  res.status(204).end();
});

/* -------------------------------------- Staff -------------------------------------- */
const staffBody = z.object({
  name: z.string().trim().min(2).max(100),
  role: z.string().trim().min(2).max(100),
  department: z.enum(['Customer Care', 'Technical Operations', 'Billing', 'Other Departments']),
  email: z.string().trim().toLowerCase().email().max(254),
});
const roleFor = { 'Customer Care': 'CUSTOMER_SERVICE', 'Technical Operations': 'TECHNICAL_OFFICER', Billing: 'BILLING_OFFICER', 'Other Departments': 'CUSTOMER_SERVICE' } as const;
const staffManagers = requireRole('SYSTEM_ADMIN', 'BRANCH_MANAGER');

const taken = async (email: string, exceptId = '') => {
  if (await prisma.employee.findFirst({ where: { email, NOT: { id: exceptId } } })) throw new HttpError(409, 'Someone already uses that email address.');
};
/** Branch managers manage their own branch, and never someone with more power than an officer. */
const manageable = async (id: string, user: StaffUser) => {
  const person = await prisma.employee.findUnique({ where: { id } });
  if (!person) throw new HttpError(404, 'Staff member not found.');
  const officer = ['CUSTOMER_SERVICE', 'TECHNICAL_OFFICER', 'BILLING_OFFICER'].includes(person.role);
  if (user.role === 'BRANCH_MANAGER' && (!officer || (person.branch && person.branch !== user.branch)))
    throw new HttpError(403, 'Only a system administrator can change this person.');
  return person;
};

portal.post('/staff', staffManagers, async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = staffBody.parse(req.body);
  await taken(body.email);
  const person = await prisma.employee.create({
    data: {
      name: body.name, email: body.email, department: body.department, jobTitle: body.role, role: roleFor[body.department],
      branch: user.role === 'BRANCH_MANAGER' ? user.branch : null,
      // Nobody knows this password. They can be given work now, and a login later.
      passwordHash: await bcrypt.hash(randomBytes(32).toString('hex'), 12),
    },
  });
  await audit(req, 'STAFF_ADDED', user.id, person.name);
  res.status(201).json({ staff: staffRow(person) });
});
portal.put('/staff/:id', staffManagers, async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = staffBody.parse(req.body);
  await manageable(String(req.params.id), user);
  await taken(body.email, String(req.params.id));
  // The login role stays the same: a new job title must not quietly change what someone can open
  const person = await prisma.employee.update({
    where: { id: String(req.params.id) },
    data: { name: body.name, email: body.email, department: body.department, jobTitle: body.role },
  });
  await audit(req, 'STAFF_CHANGED', user.id, person.name);
  res.json({ staff: staffRow(person) });
});
portal.post('/staff/:id/active', staffManagers, async (req, res) => {
  const user: StaffUser = res.locals.user;
  const { active } = z.object({ active: z.boolean() }).parse(req.body);
  const id = String(req.params.id);
  if (id === user.id) throw new HttpError(400, 'You cannot deactivate your own account.');
  await manageable(id, user);
  const person = await prisma.employee.update({ where: { id }, data: { active, ...(!active && { sessions: { deleteMany: {} } }) } });
  await audit(req, active ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED', user.id, person.name);
  res.json({ staff: staffRow(person) });
});

const roleBody = z.object({
  role: z.enum(['SYSTEM_ADMIN', 'CUSTOMER_SERVICE', 'DEPARTMENT_SUPERVISOR', 'BRANCH_MANAGER', 'TECHNICAL_OFFICER', 'BILLING_OFFICER', 'MANAGEMENT']),
  branch: z.string().nullable(),
});
/** The role decides what someone can see and do, so only a system administrator gives it, and never to themselves. */
portal.post('/staff/:id/role', requireRole('SYSTEM_ADMIN'), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const { role, branch } = roleBody.parse(req.body);
  const id = String(req.params.id);
  if (id === user.id) throw new HttpError(400, 'You cannot change your own role. Ask another system administrator.');
  if (role === 'BRANCH_MANAGER' && !branch) throw new HttpError(400, 'Choose the branch this person manages.');
  if (branch && !(await getSettings()).branches.includes(branch)) throw new HttpError(400, 'Choose a branch from the list.');

  const { before, person } = await prisma.$transaction(async (tx) => {
    // Locks the administrators, so two of them cannot remove each other at the same moment
    await tx.$queryRaw`SELECT id FROM "Employee" WHERE role IN ('SYSTEM_ADMIN', 'ADMIN') ORDER BY id FOR UPDATE`;
    const me = await tx.employee.findUniqueOrThrow({ where: { id: user.id } });
    if (!me.active || !['SYSTEM_ADMIN', 'ADMIN'].includes(me.role)) throw new HttpError(403, 'You are no longer a system administrator.');
    const before = await tx.employee.findUnique({ where: { id } });
    if (!before) throw new HttpError(404, 'Staff member not found.');
    // Signed out, so the old menu and permissions stop at once
    const person = await tx.employee.update({ where: { id }, data: { role, branch, sessions: { deleteMany: {} } } });
    return { before, person };
  });
  const text = (e: Employee) => `${titles[e.role]}${e.branch ? `, ${e.branch}` : ''}`;
  await audit(req, 'ROLE_CHANGED', user.id, `${person.name}: ${text(before)} to ${text(person)}`);
  res.json({ staff: staffRow(person) });
});

/** Gives someone a login, or a new temporary password when they forgot theirs. It is shown once and never kept. */
portal.post('/staff/:id/login', requireRole('SYSTEM_ADMIN'), async (req, res) => {
  const user: StaffUser = res.locals.user;
  const wanted = z.object({ staffId: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{2,19}$/, 'Use 3 to 20 letters, numbers or dashes for the staff ID.').optional() }).parse(req.body).staffId;
  const id = String(req.params.id);
  if (id === user.id) throw new HttpError(400, 'Change your own password from My Profile.');

  const password = temporaryPassword();
  const passwordHash = await hashPassword(password);
  const temporaryUntil = new Date(Date.now() + TEMPORARY_DAYS * 86_400_000);
  const { person, isNew } = await prisma.$transaction(async (tx) => {
    // One at a time, so two people never get the same number
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(4801)`;
    const before = await tx.employee.findUnique({ where: { id } });
    if (!before) throw new HttpError(404, 'Staff member not found.');
    if (!before.active) throw new HttpError(409, 'Reactivate this person first.');
    let staffId = before.staffId ?? wanted;
    if (!staffId) {
      const taken = await tx.employee.findMany({ where: { staffId: { startsWith: 'NW-' } }, select: { staffId: true } });
      const numbers = taken.map((e) => Number(e.staffId!.slice(3))).filter(Number.isInteger);
      staffId = `NW-${String(Math.max(0, ...numbers) + 1).padStart(4, '0')}`;
    }
    if (!before.staffId && (await tx.employee.findUnique({ where: { staffId } }))) throw new HttpError(409, `${staffId} is already used by someone else.`);
    const person = await tx.employee.update({
      where: { id },
      data: { staffId, passwordHash, mustChangePassword: true, temporaryUntil, sessions: { deleteMany: {} } },
    });
    return { person, isNew: !before.staffId };
  });
  await audit(req, isNew ? 'LOGIN_CREATED' : 'PASSWORD_RESET', user.id, `${person.name} (${person.staffId})`);
  res.set('Cache-Control', 'no-store').json({ staff: staffRow(person), password, days: TEMPORARY_DAYS });
});

/* ------------------------------------- Settings ------------------------------------ */
const hours = z.number().positive().max(2000);
const settingsBody = z.object({
  sla: z.object({ Critical: hours, High: hours, Medium: hours, Low: hours }).optional(),
  leakRates: z.record(z.string().max(60), z.number().min(0).max(10_000)).optional(),
  tariff: z.number().min(0).max(100_000).optional(),
});
portal.put('/settings', requireRole('SYSTEM_ADMIN', 'MANAGEMENT'), async (req, res) => {
  const body = settingsBody.parse(req.body);
  if (body.sla) await saveSetting('sla', body.sla);
  if (body.leakRates) await saveSetting('leakRates', body.leakRates);
  if (body.tariff !== undefined) await saveSetting('tariff', body.tariff);
  await audit(req, 'SETTINGS_CHANGED', res.locals.user.id, JSON.stringify(body).slice(0, 500));
  res.json({ settings: await getSettings() });
});

/* ------------------------------------- Outages ------------------------------------- */
const outageRoles = requireRole('SYSTEM_ADMIN', 'MANAGEMENT', 'BRANCH_MANAGER', 'DEPARTMENT_SUPERVISOR');
portal.post('/outages', outageRoles, async (req, res) => {
  const user: StaffUser = res.locals.user;
  const body = z.object({
    title: z.string().trim().min(5).max(100),
    area: z.string().trim().min(3).max(200),
    branch: z.string().nullable(),
    reason: z.string().trim().min(5).max(500),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    sms: z.boolean().default(false),
  }).parse(req.body);
  if (body.endsAt <= body.startsAt) throw new HttpError(400, 'The end must be after the start.');
  if (body.endsAt < new Date()) throw new HttpError(400, 'The end must be in the future.');
  if (body.branch && !(await getSettings()).branches.includes(body.branch)) throw new HttpError(400, 'Choose a branch from the list.');
  if (user.role === 'BRANCH_MANAGER' && body.branch !== user.branch) throw new HttpError(403, 'You can only send notices for your own branch.');

  const { sms, ...data } = body;
  const customers = await prisma.customer.findMany({
    where: { active: true, ...(body.branch && { branch: body.branch }) },
    include: { access: { where: { status: 'active' } } },
  });
  const when = (date: Date) => date.toLocaleString('en-GB', { timeZone: 'Africa/Lusaka', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const text = `${body.area}: ${body.reason} From ${when(body.startsAt)} to ${when(body.endsAt)}.`;
  const [outage] = await prisma.$transaction([
    prisma.outage.create({ data: { ...data, createdBy: user.name } }),
    prisma.customerNotification.createMany({ data: customers.map((c) => ({ customerId: c.id, category: 'supply', title: body.title, body: text })) }),
  ]);
  if (sms) for (const phone of new Set(customers.flatMap((c) => c.access.map((a) => a.phone)))) await queueSms(phone, `Nkana Water: ${body.title}. ${text}`);
  await audit(req, 'OUTAGE_NOTICE', user.id, `${body.title} (${customers.length} customers)`);
  res.status(201).json({ outage, customers: customers.length });
});
portal.post('/outages/:id/cancel', outageRoles, async (req, res) => {
  const user: StaffUser = res.locals.user;
  const outage = await prisma.outage.findUnique({ where: { id: String(req.params.id) } });
  if (!outage || outage.cancelledAt) throw new HttpError(404, 'That notice was not found or is already cancelled.');
  if (user.role === 'BRANCH_MANAGER' && outage.branch !== user.branch) throw new HttpError(403, 'This notice belongs to another branch.');
  const customers = await prisma.customer.findMany({ where: { active: true, ...(outage.branch && { branch: outage.branch }) }, select: { id: true } });
  const [updated] = await prisma.$transaction([
    prisma.outage.update({ where: { id: outage.id }, data: { cancelledAt: new Date() } }),
    prisma.customerNotification.createMany({
      data: customers.map((c) => ({ customerId: c.id, category: 'supply', title: `Cancelled: ${outage.title}`, body: `The interruption in ${outage.area} is over or will not happen.` })),
    }),
  ]);
  await audit(req, 'OUTAGE_CANCELLED', user.id, outage.title);
  res.json({ outage: updated });
});

/* -------------------------------- App access requests ------------------------------ */
const accessRoles = requireRole('SYSTEM_ADMIN', 'CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'DEPARTMENT_SUPERVISOR');
portal.get('/access-requests', accessRoles, async (_req, res) => {
  const user: StaffUser = res.locals.user;
  const rows = await prisma.customerAccess.findMany({
    where: { status: 'pending', ...(user.role === 'BRANCH_MANAGER' && { customer: { branch: user.branch ?? '' } }) },
    include: { customer: { include: { access: { where: { status: 'active', role: 'owner' } } } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json(rows.map((r) => ({
    id: r.id, role: r.role, phone: r.phone, createdAt: r.createdAt, accountNumber: r.customer.accountNumber,
    customerName: r.customer.name, address: r.customer.address, currentOwnerPhone: r.customer.access[0]?.phone,
  })));
});
portal.post('/access-requests/:id', accessRoles, async (req, res) => {
  const user: StaffUser = res.locals.user;
  const { approve } = z.object({ approve: z.boolean() }).parse(req.body);
  const request = await prisma.$transaction(async (tx) => {
    const row = await tx.customerAccess.findUnique({ where: { id: String(req.params.id) }, include: { customer: true } });
    if (!row || (user.role === 'BRANCH_MANAGER' && row.customer.branch !== user.branch)) throw new HttpError(404, 'Request not found.');
    const done = await tx.customerAccess.updateMany({
      where: { id: row.id, status: 'pending' },
      data: { status: approve ? 'active' : 'revoked', decidedAt: new Date(), decidedBy: user.name },
    });
    if (done.count === 0) throw new HttpError(409, 'Someone already decided this request.');
    if (approve && row.role === 'owner') {
      // The account has one owner number: the old one stops working
      const old = { customerId: row.customerId, role: 'owner', status: 'active', NOT: { id: row.id } };
      await tx.customerSession.deleteMany({ where: { access: old } });
      await tx.customerAccess.updateMany({ where: old, data: { status: 'revoked', decidedAt: new Date(), decidedBy: user.name } });
    }
    return { account: row.customer.accountNumber, phone: row.phone };
  });
  if (approve) await queueSms(request.phone, `Nkana Water: you can now open account ${request.account} in the app.`);
  await audit(req, approve ? 'ACCESS_APPROVED' : 'ACCESS_REFUSED', user.id, request.account);
  res.status(204).end();
});

/* ----------------------------------- Customer search ------------------------------- */
portal.get('/customers', async (req, res) => {
  const user: StaffUser = res.locals.user;
  const q = z.string().trim().max(100).parse(req.query.q ?? '');
  const digits = q.replace(/\D/g, '').replace(/^(260|0)/, '');
  const rows = await prisma.customer.findMany({
    where: {
      ...(user.role === 'BRANCH_MANAGER' && { branch: user.branch ?? '' }),
      OR: [
        { accountNumber: { contains: q, mode: 'insensitive' } },
        { meterNumber: { contains: q, mode: 'insensitive' } },
        { name: { contains: q, mode: 'insensitive' } },
        ...(digits.length >= 4 ? [{ access: { some: { phone: { contains: digits } } } }] : []),
      ],
    },
    include: { access: { where: { status: 'active', role: 'owner' } } },
    orderBy: { name: 'asc' },
    take: 50,
  });
  if (rows.length === 0 && /^[A-Za-z0-9-]*\d{4}[A-Za-z0-9-]*$/.test(q) && user.role !== 'TECHNICAL_OFFICER') {
    // Not in the app yet, but perhaps in the company's own records
    const found = await findAccount(q, 5000).catch(() => null);
    if (!found || (user.role === 'BRANCH_MANAGER' && found.branch !== user.branch)) return void res.json([]);
    await audit(req, 'ACCOUNT_OPENED', user.id, found.accountNumber);
    return void res.json([{ accountNumber: found.accountNumber, name: found.name, address: found.address, phone: found.phone || 'Not recorded' }]);
  }
  res.json(rows.map((c) => ({ accountNumber: c.accountNumber, name: c.name, address: c.address, phone: c.access[0]?.phone ?? 'Not recorded' })));
});

/* ------------------------------------- Audit log ----------------------------------- */
portal.get('/audit-logs', requireRole('SYSTEM_ADMIN', 'MANAGEMENT'), async (_req, res) => {
  const [rows, people] = await Promise.all([
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 500 }),
    prisma.employee.findMany({ select: { id: true, name: true } }),
  ]);
  const names = new Map(people.map((p) => [p.id, p.name]));
  res.json(rows.map((r) => ({ id: r.id, at: r.createdAt, action: r.action, actor: r.employeeId ? names.get(r.employeeId) ?? 'Former employee' : 'System or unknown', detail: r.detail ?? '' })));
});

