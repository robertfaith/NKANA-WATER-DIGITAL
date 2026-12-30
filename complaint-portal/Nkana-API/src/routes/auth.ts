import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config/env';
import { audit, prisma } from '../config/db';
import { HttpError } from '../lib/http';
import { checkNewPassword, hashPassword } from '../lib/passwords';
import { authenticateAny, hashToken, toUser } from '../middleware/auth';

export const auth = Router();
const makeLimiter = () => rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  // Only wrong passwords count, because a whole office can share one internet address
  skipSuccessfulRequests: true,
  message: { error: 'Too many wrong attempts. Please wait 15 minutes.' },
});
const limiter = makeLimiter();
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
  if (user.mustChangePassword && user.temporaryUntil && user.temporaryUntil < new Date()) {
    await audit(req, 'LOGIN_FAILED', user.id, 'Temporary password expired');
    return void res.status(401).json({ error: 'This temporary password has expired. Ask your administrator for a new one.' });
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
    user: toUser(user),
    ...(req.get('x-client') === 'mobile' && !req.get('origin') && { token }),
  });
});

auth.get('/me', authenticateAny, (_req, res) => void res.json({ user: res.locals.user }));

auth.post('/logout', authenticateAny, async (req, res) => {
  await prisma.session.deleteMany({ where: { tokenHash: res.locals.tokenHash } });
  await audit(req, 'LOGOUT', res.locals.user.id);
  res.clearCookie('session', cookie).status(204).end();
});

/** Used for the first sign-in with a temporary password, and later by anyone who wants a new one. */
auth.post('/password', makeLimiter(), authenticateAny, async (req, res) => {
  const body = z.object({ current: z.string().min(1).max(200), next: z.string().min(1).max(200) }).parse(req.body);
  const person = await prisma.employee.findUniqueOrThrow({ where: { id: res.locals.user.id } });
  if (!(await bcrypt.compare(body.current, person.passwordHash))) throw new HttpError(400, 'Your current password is not correct.');
  if (body.next === body.current) throw new HttpError(400, 'Choose a password that is different from the current one.');
  checkNewPassword(body.next, person);
  // Only if nobody reset it in the meantime
  const saved = await prisma.employee.updateMany({
    where: { id: person.id, passwordHash: person.passwordHash },
    data: { passwordHash: await hashPassword(body.next), mustChangePassword: false, temporaryUntil: null },
  });
  if (saved.count === 0) throw new HttpError(409, 'Your password was just changed somewhere else. Sign in again.');
  // Everyone else who may have been using the old password is signed out
  await prisma.session.deleteMany({ where: { employeeId: person.id, NOT: { tokenHash: res.locals.tokenHash } } });
  await audit(req, 'PASSWORD_CHANGED', person.id);
  res.status(204).end();
});
