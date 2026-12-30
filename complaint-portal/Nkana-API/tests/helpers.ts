import bcrypt from 'bcryptjs';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/db';

export const api = (path: string) => `/api/v1${path}`;
export const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
const passwordHash = bcrypt.hashSync('test-password-1', 4);

export async function staff(name: string, role: 'CUSTOMER_SERVICE' | 'DEPARTMENT_SUPERVISOR' | 'TECHNICAL_OFFICER' | 'MANAGEMENT' | 'BRANCH_MANAGER' | 'SYSTEM_ADMIN', branch?: string) {
  const person = await prisma.employee.create({ data: { name, role, branch, staffId: `T-${name}`.toUpperCase(), email: `${name}@test.local`.toLowerCase(), passwordHash } });
  const agent = request.agent(app);
  await agent.post(api('/auth/login')).send({ email: person.staffId, password: 'test-password-1' }).expect(200);
  return { id: person.id, name, agent };
}

export async function customer(accountNumber: string, branch: string, phone: string) {
  const row = await prisma.customer.create({ data: { accountNumber, name: `Customer ${accountNumber}`, branch, access: { create: { phone, role: 'owner', status: 'active' } } }, include: { access: true } });
  const { hashToken } = await import('../src/middleware/auth');
  const token = `token-${accountNumber}`;
  await prisma.customerSession.create({ data: { tokenHash: hashToken(token), accessId: row.access[0].id, expiresAt: new Date(Date.now() + 3_600_000) } });
  const call = (method: 'get' | 'post', path: string) => request(app)[method](api(`/customer${path}`)).set('Authorization', `Bearer ${token}`);
  return { id: row.id, call, token };
}

export const leak = (c: Awaited<ReturnType<typeof customer>>, key?: string, extra: Record<string, string> = {}) => {
  let r = c.call('post', '/leak-reports');
  if (key) r = r.set('x-report-key', key);
  const fields = { leakType: 'Burst main pipe', location: 'By the school gate', description: 'Water is running down the road', contactNumber: '0971234567', latitude: '-12.80', longitude: '28.23', accuracyMetres: '4.5', ...extra };
  for (const [name, value] of Object.entries(fields)) r = r.field(name, value);
  return r.attach('photo', jpg, 'photo.jpg');
};
export const age = (id: number, hours: number) => prisma.complaint.update({ where: { id }, data: { receivedAt: new Date(Date.now() - hours * 3_600_000) } });
export const idFrom = (reference: string) => Number(reference.split('-').at(-1));
