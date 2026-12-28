import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import multer from 'multer';
import { config } from './config/env';
import { prisma } from './config/db';
import { authenticate, requireRole } from './middleware/auth';
import { auth } from './routes/auth';
import { files } from './routes/files';

export const app = express();
app.use(helmet(), cors({ origin: config.CORS_ORIGINS, credentials: true }));
app.use(rateLimit({ windowMs: 15 * 60_000, limit: 300 }));
// CSRF defence: browsers send Origin on writes; reject ones we do not trust.
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && !config.CORS_ORIGINS.includes(origin))
    return void res.status(403).json({ error: 'Origin not allowed' });
  next();
});
app.use(express.json({ limit: '100kb' }), cookieParser());

app.get('/api/v1/health', (_req, res) => void res.json({ status: 'ok' }));
app.use('/api/v1/auth', auth);
app.use('/api/v1/files', files);
app.get('/api/v1/audit-logs', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json(await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }));
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = err instanceof multer.MulterError ? 400 : (err.status ?? 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : 'Invalid request' });
};
app.use(onError);
