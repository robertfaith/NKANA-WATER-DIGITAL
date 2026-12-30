import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { audit } from '../config/db';
import type { StaffUser } from '../lib/complaints';
import { accountAt, findAccount, layers, mapPicture, type GisAccount } from '../lib/gis';
import { HttpError } from '../lib/http';

/** The company's maps, for staff who are signed in. */
export const gis = Router();

const seesMoney = (user: StaffUser) => user.role !== 'TECHNICAL_OFFICER';
/** Technicians get what they need to find the place and the meter. */
const forStaff = (a: GisAccount, user: StaffUser) => {
  const { outline, accountNumber, name, address, branch, meterNumber, meterStatus, category, reading, previousReading, consumption, readingDate, readingNote } = a;
  const place = { outline, accountNumber, name, address, branch, meterNumber, meterStatus, category, reading, previousReading, consumption, readingDate, readingNote };
  if (!seesMoney(user)) return place;
  return { ...place, phone: a.phone, email: a.email, tariff: a.tariff, money: { opening: a.openingBalance, charges: a.charges, payments: a.payments, balance: a.balance } };
};

const number = z.coerce.number();
const query = z.union([
  z.object({ account: z.string().trim().min(3).max(30) }),
  z.object({ longitude: number.min(20).max(35), latitude: number.min(-20).max(-7) }),
]);
gis.get('/property', async (req, res) => {
  const user: StaffUser = res.locals.user;
  const q = query.parse(req.query);
  const found = 'account' in q ? await findAccount(q.account) : await accountAt(q.longitude, q.latitude);
  if (!found) throw new HttpError(404, 'account' in q ? 'No account has that number.' : 'There is no account at this place.');
  if (user.role === 'BRANCH_MANAGER' && found.branch !== user.branch) throw new HttpError(403, `This property is in ${found.branch ?? 'another branch'}. You can open your own branch.`);
  await audit(req, 'ACCOUNT_OPENED', user.id, found.accountNumber);
  res.set('Cache-Control', 'no-store').json(forStaff(found, user));
});

const picture = z.object({
  layers: z.enum(Object.keys(layers) as [keyof typeof layers, ...(keyof typeof layers)[]]),
  bbox: z.string().regex(/^(-?\d+(\.\d+)?(e-?\d+)?,){3}-?\d+(\.\d+)?(e-?\d+)?$/i),
  width: number.int().min(64).max(512),
});
const pictures = rateLimit({ windowMs: 15 * 60_000, limit: 6000, keyGenerator: (_req, res) => res.locals.user.id });
gis.get('/map', pictures, async (req, res) => {
  const q = picture.parse(req.query);
  const image = await mapPicture(q.layers, q.bbox, q.width);
  res.set({ 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=3600', 'Cross-Origin-Resource-Policy': 'same-site' }).send(image);
});
