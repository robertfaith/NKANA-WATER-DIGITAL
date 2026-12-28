import { createHash } from 'node:crypto';
import type { RequestHandler } from 'express';
import { prisma } from '../config/db';

export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export const authenticate: RequestHandler = async (req, res, next) => {
  const token: string | undefined =
    req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? req.cookies?.session;
  if (!token) return void res.status(401).json({ error: 'Sign in required' });
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { employee: true },
  });
  if (!session || session.expiresAt < new Date() || !session.employee.active)
    return void res.status(401).json({ error: 'Session expired' });
  const { id, name, role, email, staffId, branch } = session.employee;
  res.locals.user = {
    id,
    name,
    staffName: name,
    role,
    userRole: role,
    email,
    staffId,
    branch,
  };
  res.locals.tokenHash = session.tokenHash;
  next();
};

export const requireRole = (role: 'ADMIN' | 'SYSTEM_ADMIN' | 'CUSTOMER_SERVICE' | 'DEPARTMENT_SUPERVISOR' | 'BRANCH_MANAGER' | 'TECHNICAL_OFFICER' | 'BILLING_OFFICER' | 'MANAGEMENT'): RequestHandler => (_req, res, next) => {
  if (res.locals.user?.role !== role) return void res.status(403).json({ error: 'Not allowed' });
  next();
};
