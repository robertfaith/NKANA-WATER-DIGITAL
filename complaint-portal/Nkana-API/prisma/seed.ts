import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV !== 'development') throw new Error('Seeding is for development only');
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12)
    throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ characters) in .env');
  await prisma.employee.upsert({
    where: { email },
    update: {},
    create: { email, name: 'Dev Admin', role: 'ADMIN', passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Seeded ${email}`);
}

main().finally(() => prisma.$disconnect());
