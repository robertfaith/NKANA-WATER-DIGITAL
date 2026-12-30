import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { prisma } from '../config/db';
import { HttpError } from './http';
import { sendCode } from './sms';

// New on every start: codes last five minutes, so nothing of value is lost
const pepper = randomBytes(32);
const hashCode = (owner: string, phone: string, code: string) =>
  createHmac('sha256', pepper).update(`${owner}:${phone}:${code}`).digest('hex');

/** owner is an account id, or "phone:+260..." for someone without an account. */
export async function issueCode(owner: string, phone: string, purpose: string) {
  const recent = await prisma.oneTimeCode.findMany({
    where: { customerId: owner, createdAt: { gt: new Date(Date.now() - 3_600_000) } },
    orderBy: { createdAt: 'desc' },
  });
  if (recent[0] && Date.now() - recent[0].createdAt.getTime() < 60_000) throw new HttpError(429, 'Please wait a minute before asking for another code.');
  if (recent.length >= 6) throw new HttpError(429, 'Too many codes were requested. Try again in an hour.');
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await prisma.oneTimeCode.updateMany({ where: { customerId: owner, usedAt: null }, data: { usedAt: new Date() } });
  // Codes are kept for an hour after they expire, so the hourly limit can be counted
  await prisma.oneTimeCode.create({ data: { customerId: owner, phone, purpose, codeHash: hashCode(owner, phone, code), expiresAt: new Date(Date.now() + 3_600_000) } });
  await sendCode(phone, code);
}

export async function checkCode(owner: string, phone: string, purpose: string, code: string) {
  const wrong = new HttpError(401, 'Invalid or expired code.');
  const row = await prisma.oneTimeCode.findFirst({
    where: { customerId: owner, phone, purpose, usedAt: null, createdAt: { gt: new Date(Date.now() - 5 * 60_000) } },
    orderBy: { createdAt: 'desc' },
  });
  if (!row) throw wrong;
  // Count the attempt before comparing, so many guesses at once cannot slip through
  const counted = await prisma.oneTimeCode.updateMany({ where: { id: row.id, attempts: { lt: 5 } }, data: { attempts: { increment: 1 } } });
  if (counted.count === 0 || !timingSafeEqual(Buffer.from(row.codeHash), Buffer.from(hashCode(owner, phone, code)))) throw wrong;
  const used = await prisma.oneTimeCode.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (used.count === 0) throw wrong;
}
