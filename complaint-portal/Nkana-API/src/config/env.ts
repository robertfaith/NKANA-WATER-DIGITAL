import 'dotenv/config';
import path from 'node:path';
import { z } from 'zod';

const env = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().default(1999),
  DATABASE_URL: z.string().min(1),
  CORS_ORIGINS: z.string().transform((s) => s.split(',').map((o) => o.trim())),
  COOKIE_SECURE: z.enum(['true', 'false']).transform((v) => v === 'true'),
  SESSION_HOURS: z.coerce.number().positive().default(8),
  UPLOAD_DIR: z.string().min(1),
}).parse(process.env);

if (env.NODE_ENV === 'production' && (!env.COOKIE_SECURE || env.CORS_ORIGINS.some((o) => !o.startsWith('https://'))))
  throw new Error('Production requires COOKIE_SECURE=true and HTTPS origins');

export const config = { ...env, UPLOAD_DIR: path.resolve(env.UPLOAD_DIR) };
