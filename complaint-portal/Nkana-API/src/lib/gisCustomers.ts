import type { Customer } from '@prisma/client';
import { prisma } from '../config/db';
import { findAccount, gisOn, NO_BRANCH, type GisAccount } from './gis';
import { toE164 } from './phone';

const details = (a: GisAccount) => ({ name: a.name, address: a.address, balance: a.balance, gisCheckedAt: new Date() });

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
      accountNumber, meterNumber, email, branch: a.branch ?? NO_BRANCH, ...details(a),
      ...(phone && { access: { create: { phone, role: 'owner', status: 'active' } } }),
    },
  });
}

const recent = new Map<string, { at: number; account: GisAccount | null }>();
/** The latest bill and reading. Null for sample customers, and when the map server is off: then the saved balance is shown. */
export async function latest(customer: Customer): Promise<GisAccount | null> {
  if (!gisOn || !customer.gisCheckedAt) return null;
  const saved = recent.get(customer.id);
  if (saved && Date.now() - saved.at < 5 * 60_000) return saved.account;
  try {
    const found = await findAccount(customer.accountNumber, 4000);
    // Never another account, whatever the map server answers
    const account = found?.accountNumber === customer.accountNumber ? found : null;
    if (recent.size > 5000) recent.clear();
    recent.set(customer.id, { at: Date.now(), account });
    if (account)
      await prisma.customer.update({
        where: { id: customer.id },
        data: { ...details(account), meterNumber: await freeMeter(account.meterNumber, account.accountNumber), ...(account.branch && { branch: account.branch }) },
      });
    return account;
  } catch {
    return null;
  }
}
