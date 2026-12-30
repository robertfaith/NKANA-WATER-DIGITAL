// npm run import-customers -- "C:\path\to\customers.csv"
// Columns, in any order: accountNumber, meterNumber, name, phone, address, branch, balance
// Running it again updates the same accounts. Phone numbers become the approved owner of the account.
import { readFileSync } from 'node:fs';
import { prisma } from '../src/config/db';
import { toE164 } from '../src/lib/phone';
import { getSettings } from '../src/lib/settings';

function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === ',' || ch === '\n') {
      rows.at(-1)!.push(cell.trim());
      cell = '';
      if (ch === '\n') rows.push([]);
    } else cell += ch;
  }
  rows.at(-1)!.push(cell.trim());
  return rows.filter((row) => row.some(Boolean));
}

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('Say which file to import, for example: npm run import-customers -- customers.csv');
  const [head, ...rows] = parseCsv(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  for (const need of ['accountNumber', 'name', 'branch']) if (!head.includes(need)) throw new Error(`The file needs a column called ${need}`);
  const { branches } = await getSettings();

  let saved = 0;
  for (const [index, row] of rows.entries()) {
    const get = (column: string) => row[head.indexOf(column)] ?? '';
    try {
      if (!get('accountNumber') || !get('name')) throw new Error('account number or name is missing');
      if (!branches.includes(get('branch'))) throw new Error(`unknown branch "${get('branch')}"`);
      const balance = Number(get('balance') || 0);
      if (!Number.isFinite(balance)) throw new Error('the balance is not a number');
      const phone = get('phone') ? toE164(get('phone')) : null;
      const data = { meterNumber: get('meterNumber') || null, name: get('name'), address: get('address'), branch: get('branch'), balance };
      const accountNumber = get('accountNumber').toUpperCase();
      const customer = await prisma.customer.upsert({ where: { accountNumber }, update: data, create: { accountNumber, ...data } });
      if (phone)
        await prisma.customerAccess.upsert({
          where: { customerId_phone: { customerId: customer.id, phone } },
          update: { role: 'owner', status: 'active' },
          create: { customerId: customer.id, phone, role: 'owner', status: 'active' },
        });
      saved++;
    } catch (error) {
      console.error(`Row ${index + 2} skipped: ${(error as Error).message}`);
    }
  }
  console.log(`${saved} of ${rows.length} customers saved.`);
}
main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
