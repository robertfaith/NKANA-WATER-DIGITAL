import type { Customer } from '@prisma/client';
import { prisma } from '../config/db';
import { findAccount, gisOn, NO_BRANCH } from './gis';
import { toE164 } from './phone';

/** Two accounts must never share a meter here, even if the company's records do. */
const freeMeter = async (meterNumber: string | null, accountNumber: string) =>
  meterNumber && !(await prisma.customer.findFirst({ where: { meterNumber, NOT: { accountNumber } } })) ? meterNumber : null;

/** A real customer opening the app for the first time. Their number on the company's records becomes the registered one. */
export async function addFromGis(value: string): Promise<Customer | null> {
  if (!gisOn) return null;
  const a = await findAccount(value);
  if (!a) return null;
  const { accountNumber } = a;
  const known = await prisma.customer.findUnique({ where: { accountNumber } });
  if (known) return known;

  let phone: string | null = null;
  try {
    phone = toE164(a.phone.split(/[/,;&]/)[0]);
  } catch {
    // No usable number on record. They can ask for access and staff check it.
  }
  const meterNumber = await freeMeter(a.meterNumber, accountNumber);
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email) ? a.email.toLowerCase() : '';
  return prisma.customer.upsert({
    where: { accountNumber },
    update: {}, // someone else asked at the same moment
    create: {
      accountNumber, meterNumber, email, branch: a.branch ?? NO_BRANCH, name: a.name, address: a.address, gisCheckedAt: new Date(),
      ...(phone && { access: { create: { phone, role: 'owner', status: 'active' } } }),
    },
  });
}
