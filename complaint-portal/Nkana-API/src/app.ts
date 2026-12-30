import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import multer from 'multer';
import { ZodError } from 'zod';
import { config } from './config/env';
import { HttpError } from './lib/http';
import { auth } from './routes/auth';
import { customer } from './routes/customer';
import { files } from './routes/files';
import { portal } from './routes/portal';

export const app = express();
app.use(helmet());
// The mobile app signs in with a token and never with cookies, so where the request comes from does not matter
const forCustomers = (path: string) => path.startsWith('/api/v1/customer/');
const staffCors = cors({ origin: config.CORS_ORIGINS, credentials: true });
const customerCors = cors({ origin: '*', credentials: false });
app.use((req, res, next) => (forCustomers(req.path) ? customerCors : staffCors)(req, res, next));
// Map pictures come by the dozen, so they have their own limit
app.use(rateLimit({ windowMs: 15 * 60_000, limit: 3000, skip: (req) => req.path === '/api/v1/gis/map' }));
// CSRF defence: browsers send Origin on writes; reject ones we do not trust.
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !forCustomers(req.path) && origin && !config.CORS_ORIGINS.includes(origin))
    return void res.status(403).json({ error: 'Origin not allowed' });
  next();
});
app.use(express.json({ limit: '100kb' }), cookieParser());

app.get('/api/v1/health', (_req, res) => void res.json({ status: 'ok' }));
app.use('/api/v1/auth', auth);
app.use('/api/v1/customer', customer);
app.use('/api/v1/files', files);
app.use('/api/v1', portal);

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  const known = err instanceof HttpError;
  const status = known ? err.status : err instanceof ZodError || err instanceof multer.MulterError ? 400 : (err.status ?? 500);
  if (status >= 500 && !known) console.error(err);
  const message = known ? err.message
    : err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE' ? 'The file is too big. The limit is 8 MB.'
    : err instanceof ZodError ? (/^[A-Z].*\.$/.test(err.issues[0]?.message ?? '') ? err.issues[0].message : 'Some of the details are missing or not valid.')
    : status >= 500 ? 'Something went wrong. Please try again.' : 'Invalid request';
  // The portal reads "error" and the mobile app reads "message"
  res.status(status).json({ error: message, message });
};
app.use(onError);
