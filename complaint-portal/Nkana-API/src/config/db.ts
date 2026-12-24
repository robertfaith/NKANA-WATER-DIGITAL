import { PrismaClient } from '@prisma/client';
import type { Request } from 'express';

export const prisma = new PrismaClient();

export const audit = (req: Request, action: string, employeeId?: string, detail?: string) =>
  prisma.auditLog.create({ data: { action, employeeId, detail, ip: req.ip } });
