import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import type { Request } from 'express';
import { config } from './env';

export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.DATABASE_URL }) });

export const audit = (req: Request, action: string, employeeId?: string, detail?: string) =>
  prisma.auditLog.create({ data: { action, employeeId, detail, ip: req.ip } });
