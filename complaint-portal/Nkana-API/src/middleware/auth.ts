import { createHash } from 'node:crypto';
import type { Employee } from '@prisma/client';
import type { RequestHandler } from 'express';
import { prisma } from '../config/db';

export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

/** What the apps may know about the person who is signed in. */
export const toUser = ({ id, name, role, email, staffId, branch, mustChangePassword }: Employee) => ({
  id,
  name,
  staffName: name,
  role,
  userRole: role,
  email,
  staffId,
  branch,
  // The portal's staff list uses the same id
  staffRecordId: id,
  mustChangePassword,
});

/** Signed in, even if the password still has to be changed. Only for that step, "me" and signing out. */
export const authenticateAny: RequestHandler = async (req, res, next) => {
  const token: string | undefined =
    req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] ?? req.cookies?.session;
  if (!token) return void res.status(401).json({ error: 'Sign in required' });
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { employee: true },
  });
  if (!session || session.expiresAt < new Date() || !session.employee.active)
    return void res.status(401).json({ error: 'Session expired' });
  res.locals.user = toUser(session.employee);
  res.locals.tokenHash = session.tokenHash;
  next();
};

export const authenticate: RequestHandler = (req, res, next) =>
  authenticateAny(req, res, (error?: unknown) => {
    if (error) return next(error);
    if (res.locals.user.mustChangePassword) return void res.status(403).json({ error: 'Choose your own password first.' });
    next();
  });

type Role = Employee['role'];
/** The older ADMIN role can do whatever a system administrator can. */
export const requireRole = (...roles: Role[]): RequestHandler => (_req, res, next) => {
  const role: Role | undefined = res.locals.user?.role;
  if (!role || !(roles.includes(role) || (role === 'ADMIN' && roles.includes('SYSTEM_ADMIN'))))
    return void res.status(403).json({ error: 'You are not allowed to do this.' });
  next();
};
