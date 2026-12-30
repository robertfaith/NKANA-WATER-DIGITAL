import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { prisma } from '../src/config/db';
import { dayText } from '../src/lib/delays';
import { escalateLate } from '../src/lib/jobs';
import { accounts, asked, pretendGis } from './pretendGis';
import { age, api, customer, idFrom, jpg, leak, staff } from './helpers';

// Needs an empty test database: set TEST_DATABASE_URL. These tests are skipped without it.
const ready = Boolean(process.env.TEST_DATABASE_URL);
type P = Awaited<ReturnType<typeof staff>>;
type C = Awaited<ReturnType<typeof customer>>;
let care: P, boss: P, tech: P, tech2: P, manager: P, north: P, admin: P, ann: C, ben: C;

describe.runIf(ready)('the shared system', () => {
  beforeAll(async () => {
    if (!/test/.test(new URL(process.env.TEST_DATABASE_URL!).pathname)) throw new Error('The test database must have "test" in its name');
    if ((await prisma.complaint.count()) > 0) throw new Error('The test database is not empty');
    await new Promise<void>((ready) => pretendGis.listen(18888, '127.0.0.1', ready));
    care = await staff('Care', 'CUSTOMER_SERVICE');
    boss = await staff('Boss', 'DEPARTMENT_SUPERVISOR');
    tech = await staff('Tech', 'TECHNICAL_OFFICER');
    tech2 = await staff('Tech2', 'TECHNICAL_OFFICER');
    manager = await staff('Exec', 'MANAGEMENT');
    north = await staff('North', 'BRANCH_MANAGER', 'Chimwemwe');
    admin = await staff('Admin', 'SYSTEM_ADMIN');
    ann = await customer('A1', 'Nkana East', '+260971111111');
    ben = await customer('B1', 'Chimwemwe', '+260972222222');
  });
  afterAll(() => {
    pretendGis.close();
    return prisma.$disconnect();
  });

  const post = (p: P, id: number, action: string, body: object = {}) => p.agent.post(api(`/complaints/${id}/${action}`)).send(body);
  const sync = async (p: P) => (await p.agent.get(api('/sync')).expect(200)).body;
  const report = async (c: C, extra = {}) => idFrom((await leak(c, undefined, extra).expect(200)).body.reference);

  it('keeps staff and customers apart', async () => {
    await request(app).get(api('/sync')).expect(401);
    await request(app).get(api('/sync')).set('Authorization', `Bearer ${ann.token}`).expect(401);
    await care.agent.get(api('/customer/complaints')).expect(401);
    await request(app).get(api('/customer/complaints')).expect(401);
  });

  it('takes a report from customer to resolved and confirmed', async () => {
    const id = await report(ann);
    const seen = (await sync(care)).complaints.find((c: { id: string }) => c.id === String(id));
    expect(seen).toMatchObject({ status: 'Open', priority: 'Critical', branch: 'Nkana East', gps: { latitude: -12.8, accuracyMetres: 4.5 } });
    expect((await sync(care)).notifications[0].message).toContain('Burst main pipe');
    await care.agent.get(api(`/complaints/${id}/photos/${seen.photos[0].id}`)).expect(200).expect('Content-Type', /jpeg/);

    await post(tech, id, 'assign', { staffId: tech.id }).expect(403);
    await post(care, id, 'assign', { staffId: tech.id }).expect(200);
    await post(tech2, id, 'start').expect(403);
    await post(tech, id, 'start').expect(200);
    await post(tech, id, 'submit', { note: 'Pipe replaced' }).expect(400); // no photo of the repair
    await tech.agent.post(api(`/complaints/${id}/submit`)).field('note', 'Pipe replaced').field('materials', '2 m of pipe').attach('after', Buffer.from('<svg onload=x>'), 'x.jpg').expect(400);
    await tech.agent.post(api(`/complaints/${id}/submit`)).field('note', 'Pipe replaced').field('materials', '2 m of pipe').attach('after', jpg, 'a.jpg').expect(200);
    await post(tech, id, 'approve').expect(403);
    const [one, two] = await Promise.all([post(boss, id, 'approve'), post(boss, id, 'approve')]);
    expect([one.status, two.status].sort()).toEqual([200, 409]); // two clicks, one approval

    const [mine] = (await ann.call('get', '/complaints').expect(200)).body;
    expect(mine).toMatchObject({ status: 'Fixed', canConfirm: true });
    expect(JSON.stringify(mine)).not.toMatch(/Tech|Boss|Pipe replaced/); // no staff names or notes
    await ben.call('post', `/complaints/${id}/confirm`).send({ fixed: true }).expect(404);
    await ann.call('post', `/complaints/${id}/confirm`).send({ fixed: false, comment: 'Still leaking badly' }).expect(200);
    expect(await prisma.complaint.findUnique({ where: { id } })).toMatchObject({ status: 'Escalated', reopenedCount: 1, resolvedAt: null });
    await post(tech, id, 'start').expect(200);
    await tech.agent.post(api(`/complaints/${id}/submit`)).field('note', 'Joint sealed').attach('after', jpg, 'a.jpg').expect(200);
    await post(boss, id, 'approve').expect(200);
    await ann.call('post', `/complaints/${id}/confirm`).send({ fixed: true }).expect(200);
    await ann.call('post', `/complaints/${id}/confirm`).send({ fixed: false, comment: 'Changed my mind' }).expect(409);
    expect((await ann.call('get', '/complaints')).body[0].status).toBe('Closed');
  });

  it('saves a report once, even when the phone sends it many times', async () => {
    const answers = await Promise.all([1, 2, 3, 4].map(() => leak(ann, 'same-report-key')));
    expect(answers.map((a) => a.status)).toEqual([200, 200, 200, 200]);
    expect(new Set(answers.map((a) => a.body.reference)).size).toBe(1);
  });

  it('refuses reports without a photo, with a bad location or a bad number', async () => {
    await leak(ann, undefined, { accuracyMetres: '400' }).expect(400);
    await leak(ann, undefined, { contactNumber: '12345' }).expect(400);
    await ann.call('post', '/leak-reports').field('leakType', 'Other').expect(400);
    await ann.call('post', '/complaints').field('category', 'Other').field('subject', 'Rude staff').field('description', 'A long enough description here').field('contactNumber', '0971234567').expect(200);
  });

  it('shows a branch manager only their own branch', async () => {
    const other = await report(ann);
    const own = await report(ben);
    const ids = (await sync(north)).complaints.map((c: { id: string }) => c.id);
    expect(ids).toContain(String(own));
    expect(ids).not.toContain(String(other));
    await post(north, other, 'assign', { staffId: tech.id }).expect(404);
    await post(north, own, 'assign', { staffId: tech.id }).expect(200);
  });

  it('escalates late work by itself, and asks for a valid reason', async () => {
    const id = await report(ann); // Critical: 24 hours
    await post(boss, id, 'assign', { staffId: tech.id }).expect(200);
    await post(tech, id, 'start').expect(200);
    await age(id, 30);
    await Promise.all([escalateLate(), escalateLate()]); // two at once must not double up
    expect(await prisma.complaint.findUnique({ where: { id } })).toMatchObject({ status: 'Escalated', escalationLevel: 1 });
    expect(await prisma.complaintEvent.count({ where: { complaintId: id, title: { contains: 'because it is late' } } })).toBe(1);
    await post(tech, id, 'start').expect(200);
    await tech.agent.post(api(`/complaints/${id}/submit`)).field('note', 'Done').attach('after', jpg, 'a.jpg').expect(409);

    const reason = { category: 'Bad weather', explanation: 'Heavy rain flooded the trench, so we are pumping it out first', newDate: dayText(Date.now() + 2 * 86_400_000) };
    await post(boss, id, 'delays', reason).expect(403);
    await post(tech, id, 'delays', { ...reason, explanation: 'busy busy busy busy busy busy busy' }).expect(400);
    await post(tech, id, 'delays', { ...reason, newDate: '2020-01-01' }).expect(400);
    await post(tech, id, 'delays', reason).expect(200);
    await post(tech, id, 'delays/review', { accepted: true }).expect(403);
    await tech.agent.post(api(`/complaints/${id}/submit`)).field('note', 'Done').attach('after', jpg, 'a.jpg').expect(200);
    await post(boss, id, 'approve').expect(409); // the reason has not been accepted yet
    await post(boss, id, 'delays/review', { accepted: true }).expect(200);
    await post(boss, id, 'approve').expect(200);

    const very = await report(ann);
    await age(very, 60);
    await escalateLate();
    expect((await sync(manager)).notifications.some((n: { link: string }) => n.link === `/complaints/${very}`)).toBe(true);
  });

  it('stops people approving their own work', async () => {
    const id = await report(ann);
    await post(care, id, 'assign', { staffId: boss.id }).expect(200);
    await post(boss, id, 'start').expect(200);
    await boss.agent.post(api(`/complaints/${id}/submit`)).field('note', 'Done').attach('after', jpg, 'a.jpg').expect(200);
    await post(boss, id, 'approve').expect(403);
    await post(admin, id, 'approve').expect(200);
  });

  it('joins reports of the same problem and answers every customer', async () => {
    const main = await report(ann);
    const twin = await report(ben);
    await post(care, main, 'join', { duplicateId: String(twin) }).expect(200);
    await post(care, twin, 'assign', { staffId: tech.id }).expect(409);
    expect((await sync(care)).complaints.find((c: { id: string }) => c.id === String(main)).duplicates).toHaveLength(1);
    await post(care, main, 'assign', { staffId: tech.id }).expect(200);
    await post(tech, main, 'start').expect(200);
    await tech.agent.post(api(`/complaints/${main}/submit`)).field('note', 'Done').attach('after', jpg, 'a.jpg').expect(200);
    await post(boss, main, 'approve').expect(200);
    const seen = (await ben.call('get', '/complaints')).body.find((c: { id: string }) => c.id === String(twin));
    expect(seen).toMatchObject({ status: 'Fixed', canConfirm: true });
    const photos = await prisma.complaintPhoto.findMany({ where: { complaintId: main } });
    await ben.call('get', `/complaints/${twin}/photos/${photos.find((p) => p.stage === 'AFTER')!.id}`).expect(200);
    await ben.call('get', `/complaints/${twin}/photos/${photos.find((p) => p.stage === 'REPORT')!.id}`).expect(404); // Ann's own picture
    await ben.call('post', `/complaints/${twin}/confirm`).send({ fixed: false, comment: 'Water is still running' }).expect(200);
    expect((await prisma.complaint.findUnique({ where: { id: main } }))?.status).toBe('Escalated');
  });

  it('signs customers in with a code, and never lets a new number straight in', async () => {
    const { vi } = await import('vitest');
    const sms = await import('../src/lib/sms');
    const codes: string[] = [];
    vi.spyOn(sms, 'sendCode').mockImplementation(async (_to, code) => void codes.push(code));
    const ask = (body: object) => request(app).post(api('/customer/auth/otp/request')).send(body);
    const verify = (body: object) => request(app).post(api('/customer/auth/otp/verify')).send(body);

    const look = await request(app).post(api('/customer/auth/lookup')).send({ meterOrAccount: 'a1' }).expect(200);
    expect(look.body.maskedPhone).not.toContain('71111');
    const known = { accountNumber: 'A1', method: 'registered' };
    await ask(known).expect(200);
    await ask(known).expect(429);
    const wrong = codes[0] === '000000' ? '111111' : '000000';
    await verify({ ...known, code: wrong }).expect(401);
    const ok = await verify({ ...known, code: codes[0] }).expect(200);
    await request(app).get(api('/customer/auth/me')).set('Authorization', `Bearer ${ok.body.token}`).expect(200);
    await verify({ ...known, code: codes[0] }).expect(401); // used once only

    const stranger = { accountNumber: 'B1', method: 'update', phone: '0973333333' };
    await ask(stranger).expect(200);
    expect((await verify({ ...stranger, code: codes[1] }).expect(200)).body).toEqual({ status: 'pending' });
    const [row] = (await care.agent.get(api('/access-requests')).expect(200)).body;
    await care.agent.post(api(`/access-requests/${row.id}`)).send({ approve: true }).expect(204);
    await ben.call('get', '/auth/me').expect(401); // the old owner number is signed out

    const guess = { accountNumber: 'B1', method: 'registered' };
    await prisma.oneTimeCode.updateMany({ data: { createdAt: new Date(Date.now() - 120_000) } });
    await ask(guess).expect(200);
    const bad = codes[2] === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++) await verify({ ...guess, code: bad }).expect(401);
    await verify({ ...guess, code: codes[2] }).expect(401); // locked after five wrong guesses
  });

  it('sends outage notices to the right customers only', async () => {
    const body = { title: 'Pump repair', area: 'Riverside', branch: 'Nkana East', reason: 'A pump is being replaced.', startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 7_200_000).toISOString(), sms: true };
    await tech.agent.post(api('/outages')).send(body).expect(403);
    await north.agent.post(api('/outages')).send(body).expect(403);
    const sent = await manager.agent.post(api('/outages')).send(body).expect(201);
    expect(sent.body.customers).toBe(1);
    expect((await ann.call('get', '/account/dashboard')).body.announcements).toHaveLength(1);
    expect((await ann.call('get', '/notifications')).body.some((n: { title: string }) => n.title === 'Pump repair')).toBe(true);
    expect(await prisma.smsMessage.count({ where: { to: '+260971111111', status: 'not_configured' } })).toBeGreaterThan(0);
    await manager.agent.post(api(`/outages/${sent.body.outage.id}/cancel`)).expect(200);
    expect((await ann.call('get', '/account/dashboard')).body.announcements).toHaveLength(0);
  });

  it('protects staff accounts and settings', async () => {
    const person = { name: 'New Person', role: 'Plumber', department: 'Technical Operations', email: 'new@test.local' };
    await care.agent.post(api('/staff')).send(person).expect(403);
    const made = await north.agent.post(api('/staff')).send(person).expect(201);
    await north.agent.post(api('/staff')).send(person).expect(409);
    await north.agent.post(api(`/staff/${admin.id}/active`)).send({ active: false }).expect(403);
    await admin.agent.post(api(`/staff/${admin.id}/active`)).send({ active: false }).expect(400);
    await north.agent.post(api(`/staff/${made.body.staff.id}/active`)).send({ active: false }).expect(200);
    await admin.agent.post(api(`/staff/${tech2.id}/active`)).send({ active: false }).expect(200);
    await tech2.agent.get(api('/sync')).expect(401); // signed out at once
    await tech.agent.put(api('/settings')).send({ tariff: 5 }).expect(403);
    await admin.agent.put(api('/settings')).send({ tariff: 12.5 }).expect(200);
    expect((await sync(care)).settings.tariff).toBe(12.5);
  });

  it('lets only a system administrator give roles', async () => {
    const helper = await staff('Helper', 'CUSTOMER_SERVICE');
    const give = (p: P, id: string, role: string, branch: string | null = null) => p.agent.post(api(`/staff/${id}/role`)).send({ role, branch });
    for (const p of [care, boss, manager, north]) await give(p, helper.id, 'SYSTEM_ADMIN').expect(403);
    await give(admin, admin.id, 'MANAGEMENT').expect(400);
    await give(admin, helper.id, 'KING').expect(400);
    await give(admin, helper.id, 'BRANCH_MANAGER').expect(400);
    await give(admin, helper.id, 'BRANCH_MANAGER', 'Nowhere').expect(400);
    const done = await give(admin, helper.id, 'BRANCH_MANAGER', 'Chimwemwe').expect(200);
    expect(done.body.staff).toMatchObject({ loginRole: 'BRANCH_MANAGER', branch: 'Chimwemwe' });
    expect(done.body.staff).not.toHaveProperty('passwordHash');
    await helper.agent.get(api('/sync')).expect(401); // signed out
    await helper.agent.post(api('/auth/login')).send({ email: 'T-HELPER', password: 'test-password-1' }).expect(200);
    expect((await sync(helper)).complaints.every((c: { branch: string }) => c.branch === 'Chimwemwe')).toBe(true);

    // Two administrators removing each other: one must remain
    await give(admin, helper.id, 'SYSTEM_ADMIN').expect(200);
    await helper.agent.post(api('/auth/login')).send({ email: 'T-HELPER', password: 'test-password-1' }).expect(200);
    const both = await Promise.all([give(admin, helper.id, 'CUSTOMER_SERVICE'), give(helper, admin.id, 'CUSTOMER_SERVICE')]);
    expect(both.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await prisma.employee.count({ where: { role: 'SYSTEM_ADMIN', active: true } })).toBe(1);
    // Put things back for the next test
    await prisma.employee.update({ where: { id: admin.id }, data: { role: 'SYSTEM_ADMIN' } });
    await admin.agent.post(api('/auth/login')).send({ email: 'T-ADMIN', password: 'test-password-1' }).expect(200);
    expect(await prisma.auditLog.count({ where: { action: 'ROLE_CHANGED' } })).toBeGreaterThan(2);
  });

  it('creates logins with a temporary password that must be changed', async () => {
    const make = (id: string, body: object = {}, p = admin) => p.agent.post(api(`/staff/${id}/login`)).send(body);
    const signIn = async (staffId: string, password: string, status = 200) => {
      const agent = request.agent(app);
      const answer = await agent.post(api('/auth/login')).send({ email: staffId, password }).expect(status);
      return { agent, answer };
    };
    const add = async (name: string) =>
      (await admin.agent.post(api('/staff')).send({ name, role: 'Plumber', department: 'Technical Operations', email: `${name}@test.local`.toLowerCase().replace(' ', '.') }).expect(201)).body.staff.id as string;
    const one = await add('Mary Bwalya');
    const two = await add('John Tembo');
    await make(one, {}, manager).expect(403);
    await make(one, {}, north).expect(403);
    await make(admin.id).expect(400);
    await make(one, { staffId: 'no spaces!' }).expect(400);
    await make(one, { staffId: 't-care' }).expect(409);

    const [a, b] = (await Promise.all([make(one), make(two)])).map((r) => r.body);
    expect(a.staff.staffId).toMatch(/^NW-\d{4}$/);
    expect(a.staff.staffId).not.toBe(b.staff.staffId); // made at the same moment
    expect(JSON.stringify(await prisma.auditLog.findMany())).not.toContain(a.password);

    const { agent } = await signIn(a.staff.staffId, a.password);
    expect((await agent.get(api('/auth/me')).expect(200)).body.user.mustChangePassword).toBe(true);
    await agent.get(api('/sync')).expect(403); // nothing else opens yet
    const change = (current: string, next: string) => agent.post(api('/auth/password')).send({ current, next });
    await change('wrong', 'river-lamp-orange-42').expect(400);
    await change(a.password, 'short1').expect(400);
    await change(a.password, a.password).expect(400);
    await change(a.password, 'MaryBwalya123').expect(400);
    await change(a.password, 'password12345').expect(400);
    const other = await signIn(a.staff.staffId, a.password);
    await change(a.password, 'river-lamp-orange-42').expect(204);
    await agent.get(api('/sync')).expect(200);
    await other.agent.get(api('/auth/me')).expect(401); // the other device is signed out
    await signIn(a.staff.staffId, a.password, 401);
    await signIn(a.staff.staffId, 'river-lamp-orange-42');

    // A reset keeps the staff ID and stops the old password
    const again = (await make(one, { staffId: 'NW-9999' }).expect(200)).body;
    expect(again.staff.staffId).toBe(a.staff.staffId);
    await signIn(a.staff.staffId, 'river-lamp-orange-42', 401);
    await prisma.employee.update({ where: { id: one }, data: { temporaryUntil: new Date(Date.now() - 1000) } });
    expect((await signIn(a.staff.staffId, again.password, 401)).answer.body.error).toContain('expired');
  }, 60_000);

  it('takes water applications from people with and without an account', async () => {
    const phone = '0966000001';
    const e164 = '+260966000001';
    const { hashToken } = await import('../src/middleware/auth');
    // Codes: one use, and only for the number they were sent to
    await request(app).post(api('/customer/applications/code')).send({ phone }).expect(200);
    await request(app).post(api('/customer/applications/code')).send({ phone }).expect(429);
    await request(app).post(api('/customer/applications/verify')).send({ phone, code: '000000' }).expect(401);
    await prisma.applicantSession.createMany({ data: [
      { tokenHash: hashToken('guest-1'), phone: e164, expiresAt: new Date(Date.now() + 60_000) },
      { tokenHash: hashToken('guest-2'), phone: '+260966000002', expiresAt: new Date(Date.now() + 60_000) },
      { tokenHash: hashToken('guest-old'), phone: e164, expiresAt: new Date(Date.now() - 1) },
    ] });
    const as = (token: string, method: 'get' | 'post', path = '') => request(app)[method](api(`/customer/applications${path}`)).set('Authorization', `Bearer ${token}`);
    const pdf = Buffer.from('%PDF-1.4 test');
    const apply = (token: string, extra: Record<string, string> = {}, file: Buffer | null = pdf, key?: string) => {
      let r = as(token, 'post');
      if (key) r = r.set('x-report-key', key);
      const fields = { applicationType: 'New water connection', fullName: 'Chileshe Mwale', nrc: '123456/10/1', phone, propertyAddress: 'Plot 12, Riverside, Kitwe', ...extra };
      for (const [name, value] of Object.entries(fields)) r = r.field(name, value);
      return file ? r.attach('documents', file, 'NRC copy.pdf') : r;
    };
    await request(app).get(api('/customer/applications')).expect(401);
    await as('guest-old', 'get').expect(401);
    await apply('guest-1', { nrc: '12' }).expect(400);
    await apply('guest-1', {}, null).expect(400);
    await apply('guest-1', {}, Buffer.from('<html><script>')).expect(400);
    await apply('guest-1', { applicationType: 'Reconnection' }).expect(400); // needs the account number

    const first = (await apply('guest-1', {}, pdf, 'same-key-1').expect(200)).body;
    expect((await apply('guest-1', {}, pdf, 'same-key-1').expect(200)).body.reference).toBe(first.reference);
    const id = idFrom(first.reference);
    const seen = (await as('guest-1', 'get').expect(200)).body;
    expect(seen).toHaveLength(1);
    expect(JSON.stringify(seen)).not.toContain('123456/10/1');
    expect((await as('guest-2', 'get').expect(200)).body).toHaveLength(0);
    // A guest token opens nothing else
    await request(app).get(api('/customer/account/profile')).set('Authorization', 'Bearer guest-1').expect(401);

    // Staff: who may see it, and who may decide
    const act = (p: P, action: string, body: object = {}) => p.agent.post(api(`/applications/${id}/action`)).send({ action, ...body });
    await tech.agent.get(api('/applications')).expect(403);
    const list = (await care.agent.get(api('/applications')).expect(200)).body;
    expect(list.applications[0]).toMatchObject({ id: String(id), status: 'Received' });
    expect(JSON.stringify(list)).not.toContain('123456/10/1');
    await north.agent.get(api(`/applications/${id}`)).expect(404); // no branch chosen yet
    const opened = (await care.agent.get(api(`/applications/${id}`)).expect(200)).body;
    expect(opened).toMatchObject({ nrc: '123456/10/1', documents: [{ name: 'NRC copy.pdf', pdf: true }] });
    const file = await care.agent.get(api(`/applications/${id}/documents/${opened.documents[0].id}`)).expect(200);
    expect(file.headers['content-disposition']).toContain('attachment');
    await tech.agent.get(api(`/applications/${id}/documents/${opened.documents[0].id}`)).expect(403);
    await act(manager, 'check').expect(403);
    await act(care, 'approve').expect(403); // officers prepare, supervisors decide
    await act(boss, 'approve').expect(409); // not checked yet
    await act(care, 'check').expect(200);
    await act(care, 'branch', { branch: 'Moon Branch' }).expect(400);
    await act(care, 'branch', { branch: 'Chimwemwe' }).expect(200);
    await north.agent.get(api(`/applications/${id}`)).expect(200);

    // Missing papers: only then can the applicant add some, and only their own application
    const more = (token: string) => as(token, 'post', `/${id}/documents`).attach('documents', jpg, 'lease.jpg');
    await more('guest-1').expect(409);
    await act(care, 'documents', { message: 'Proof that you own or rent the plot' }).expect(200);
    await more('guest-2').expect(404);
    expect((await more('guest-1').expect(200)).body).toMatchObject({ status: 'Being checked', documentCount: 2 });
    await act(care, 'visit', { date: '2020-01-01' }).expect(400);
    await act(care, 'visit', { date: dayText(Date.now() + 5 * 86_400_000) }).expect(200);
    const both = await Promise.all([act(boss, 'approve'), act(north, 'decline', { message: 'There is no pipe near this plot' })]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    const texts = await prisma.smsMessage.findMany({ where: { to: e164 } });
    expect(texts.length).toBeGreaterThan(4);
    expect(JSON.stringify(texts)).not.toContain('Care');

    // A signed-in owner needs no code, and the account is already proven
    const own = (await apply(ann.token, { applicationType: 'Reconnection', accountNumber: 'B1' }).expect(200)).body;
    expect((await care.agent.get(api(`/applications/${idFrom(own.reference)}`))).body).toMatchObject({ accountNumber: 'A1', accountChecked: true, branch: 'Nkana East' });
    await expect(prisma.applicationEvent.deleteMany()).rejects.toThrow();
  }, 30_000);

  it("uses the company's own accounts and branches, safely", async () => {
    const customerApi = (path: string, body: object, status = 200) => request(app).post(api(`/customer${path}`)).send(body).expect(status);
    // A real customer who was never in the app: with or without the zeros, or by meter
    const first = await customerApi('/auth/lookup', { meterOrAccount: '7001001' });
    expect(first.body).toEqual({ accountNumber: '0007001001', maskedPhone: '+26097****111' });
    await customerApi('/auth/lookup', { meterOrAccount: 'pm-551' });
    await customerApi('/auth/lookup', { meterOrAccount: '0007001001' });
    expect(await prisma.customer.count({ where: { accountNumber: '0007001001' } })).toBe(1);
    expect(await prisma.customer.findUnique({ where: { accountNumber: '0007001001' } })).toMatchObject({ name: 'MR T PRETEND', branch: 'Chimwemwe', address: '12, Test Street, Test Area' });
    // No usable phone on record: nobody can take the account without staff
    expect((await customerApi('/auth/lookup', { meterOrAccount: '7001002' })).body.maskedPhone).toBeNull();
    await customerApi('/auth/otp/request', { accountNumber: '0007001002', method: 'registered' }, 400);
    await customerApi('/auth/lookup', { meterOrAccount: '999999' }, 404);
    // What someone types never becomes part of the question
    const before = asked.length;
    await customerApi('/auth/lookup', { meterOrAccount: "1' OR '1'='1" }, 404);
    expect(asked.length).toBe(before);

    const { hashToken } = await import('../src/middleware/auth');
    const access = await prisma.customerAccess.findFirstOrThrow({ where: { phone: '+260977000111' } });
    await prisma.customerSession.create({ data: { tokenHash: hashToken('gis-customer'), accessId: access.id, expiresAt: new Date(Date.now() + 60_000) } });
    const home = await request(app).get(api('/customer/account/dashboard')).set('Authorization', 'Bearer gis-customer').expect(200);
    // Money and readings never come from the map server
    expect(home.body).toMatchObject({ balance: { amount: null }, usage: [] });
    expect(asked.filter((q) => q.includes('custkey')).length).toBeGreaterThan(0);
    expect(asked.join()).not.toMatch(/blnce|charges|paymnts|reading|consump/);

    // A leak goes to the branch where it is: Ann lives in Nkana East
    const id = await report(ann, { latitude: '-12.79', longitude: '28.25' });
    expect((await sync(care)).complaints.find((c: { id: string }) => c.id === String(id)).branch).toBe('Chimwemwe');

    // Staff
    const property = (p: P, q: string) => p.agent.get(api(`/gis/property?${q}`));
    await request(app).get(api('/gis/property?account=7001001')).expect(401);
    await request(app).get(api('/gis/map?layers=properties&bbox=1,2,3,4&width=256')).expect(401);
    const [x, y] = accounts[0].at;
    expect((await property(care, `longitude=${x}&latitude=${y}`).expect(200)).body).toMatchObject({ accountNumber: '0007001001', phone: '0977000111' });
    const technician = (await property(tech, 'account=7001001').expect(200)).body;
    expect(technician).toMatchObject({ meterNumber: 'PM-551' });
    expect(JSON.stringify(technician)).not.toContain('300.5');
    expect(technician).not.toHaveProperty('phone');
    await property(north, 'account=7001001').expect(200); // Chimwemwe
    await property(north, 'account=7001002').expect(403); // Nkana East
    await property(care, 'longitude=28.3&latitude=-12.7').expect(404);
    expect(await prisma.auditLog.count({ where: { action: 'ACCOUNT_OPENED' } })).toBe(3);
    await tech.agent.get(api('/gis/map?layers=branches&bbox=1.5,-2,3,4&width=256')).expect(200).expect('Content-Type', 'image/png');
    await care.agent.get(api('/gis/map?layers=propertyshapefile_debt&bbox=1,2,3,4&width=256')).expect(400);
    expect((await care.agent.get(api('/customers?q=7001002')).expect(200)).body[0]).toMatchObject({ accountNumber: '0007001002' });

    // Directions
    const way = (p: P, to: string) => p.agent.get(api(`/directions?from=28.2,-12.8&to=${to}`));
    await request(app).get(api('/directions?from=28.2,-12.8&to=28.21,-12.81')).expect(401);
    expect((await way(tech, '28.21,-12.81').expect(200)).body).toMatchObject({ steps: [{ type: 'depart' }, { type: 'turn', modifier: 'left', name: 'School Street' }, { type: 'arrive' }] });
    const routes = asked.length;
    await way(care, '28.21,-12.81').expect(200); // saved, so not asked twice
    expect(asked.length).toBe(routes);
    await way(tech, '28.21,-8.5').expect(404);
    await way(tech, '0,51').expect(400);
    await way(tech, '1;evil').expect(400);

    // The map server is off: people already in the app keep working
    await new Promise((done) => { pretendGis.close(done); pretendGis.closeAllConnections(); });
    await customerApi('/auth/lookup', { meterOrAccount: '7009999' }, 503);
    await customerApi('/auth/lookup', { meterOrAccount: '0007001001' });
    await report(ann);
    await property(care, 'account=7001001').expect(503);
  }, 30_000);

  it('never lets history be changed or deleted', async () => {
    await expect(prisma.auditLog.deleteMany()).rejects.toThrow();
    await expect(prisma.complaintEvent.updateMany({ data: { title: 'x' } })).rejects.toThrow();
    await care.agent.get(api('/audit-logs')).expect(403);
    expect((await manager.agent.get(api('/audit-logs')).expect(200)).body.length).toBeGreaterThan(5);
  });
});
