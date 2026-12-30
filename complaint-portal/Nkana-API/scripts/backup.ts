// npm run backup
import { prisma } from '../src/config/db';
import { backup } from '../src/lib/backup';

backup()
  .catch((error: Error) => {
    console.error('The backup failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
