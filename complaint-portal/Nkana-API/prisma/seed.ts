import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV !== 'development') throw new Error('Seeding is for development only');
  const password = process.env.SEED_TEST_PASSWORD ?? 'Nkana@2026Test';
  if (password.length < 12) throw new Error('SEED_TEST_PASSWORD must be 12+ characters');

  const accounts = [
    { staffId: 'NW-0002', email: 'mwansa.chileshe@nkanawater.co.zm', name: 'Mwansa Chileshe', role: 'CUSTOMER_SERVICE' as const },
    { staffId: 'NW-0003', email: 'chanda.mulenga@nkanawater.co.zm', name: 'Chanda Mulenga', role: 'DEPARTMENT_SUPERVISOR' as const },
    { staffId: 'NW-0004', email: 'natasha.phiri@nkanawater.co.zm', name: 'Natasha Phiri', role: 'TECHNICAL_OFFICER' as const },
    { staffId: 'NW-0005', email: 'joseph.zulu@nkanawater.co.zm', name: 'Joseph Zulu', role: 'BILLING_OFFICER' as const },
    { staffId: 'NW-0006', email: 'grace.banda@nkanawater.co.zm', name: 'Grace Banda', role: 'MANAGEMENT' as const },
    { staffId: 'NW-0007', email: 'bwalya.kasonde@nkanawater.co.zm', name: 'Bwalya Kasonde', role: 'BRANCH_MANAGER' as const, branch: 'North Branch' },
  ];

  const passwordHash = await bcrypt.hash(password, 12);
  for (const account of accounts) {
    await prisma.employee.upsert({
      where: { email: account.email },
      update: { name: account.name, staffId: account.staffId, role: account.role, branch: 'branch' in account ? account.branch : null, active: true },
      create: { ...account, passwordHash },
    });
  }
  console.log(`Seeded ${accounts.length} development accounts`);
}

main().finally(() => prisma.$disconnect());
