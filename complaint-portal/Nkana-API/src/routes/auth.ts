import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config/env';
import { audit, prisma } from '../config/db';
import { authenticate, hashToken } from '../middleware/auth';

export const auth = Router();
const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 10 });
const login = z.object({ email: z.string().trim().min(1).max(254), password: z.string().min(1).max(72) });
const cookie = { httpOnly: true, sameSite: 'lax' as const, secure: config.COOKIE_SECURE, path: '/' };
const dummyHash = bcrypt.hashSync('not-a-real-password', 12);

auth.post('/login', limiter, async (req, res) => {
  const body = login.safeParse(req.body);
  if (!body.success) return void res.status(400).json({ error: 'Enter a valid email and password' });
  const signInName = body.data.email.toLowerCase();
  const user = signInName.includes('@')
    ? await prisma.employee.findUnique({ where: { email: signInName } })
    : await prisma.employee.findUnique({ where: { staffId: signInName.toUpperCase() } });
  const ok = await bcrypt.compare(body.data.password, user?.passwordHash ?? dummyHash);
  if (!user || !user.active || !ok) {
    await audit(req, 'LOGIN_FAILED', user?.id);
    return void res.status(401).json({ error: 'Incorrect email or password' });
  }
  const token = randomBytes(32).toString('hex');
  const maxAge = config.SESSION_HOURS * 3_600_000;
  await prisma.session.create({
    data: { tokenHash: hashToken(token), employeeId: user.id, expiresAt: new Date(Date.now() + maxAge) },
  });
  await audit(req, 'LOGIN', user.id);
  res.cookie('session', token, { ...cookie, maxAge });
  // Only the mobile app gets the token in the body; store it with expo-secure-store.
  res.json({
    user: {
      id: user.id,
      name: user.name,
      staffName: user.name,
      role: user.role,
      userRole: user.role,
      email: user.email,
      staffId: user.staffId,
      branch: user.branch,
    },
    ...(req.get('x-client') === 'mobile' && !req.get('origin') && { token }),
  });
});

auth.get('/me', authenticate, (_req, res) => void res.json({ user: res.locals.user }));

auth.post('/logout', authenticate, async (req, res) => {
  await prisma.session.deleteMany({ where: { tokenHash: res.locals.tokenHash } });
  await audit(req, 'LOGOUT', res.locals.user.id);
  res.clearCookie('session', cookie).status(204).end();
});
