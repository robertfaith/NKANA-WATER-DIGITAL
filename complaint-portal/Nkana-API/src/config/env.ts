import 'dotenv/config';
import os from 'node:os';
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
  CUSTOMER_SESSION_DAYS: z.coerce.number().positive().default(30),
  UPLOAD_DIR: z.string().min(1),
  /** Outside the project folder, so customer records never end up in Git. */
  BACKUP_DIR: z.string().min(1).default(path.join(os.homedir(), 'Nkana-Backups')),
  /** Only needed when pg_dump is not in the usual PostgreSQL folder. */
  PG_BIN_DIR: z.string().optional(),
  /** The company's map server, inside the office network. Empty switches it off. */
  GIS_URL: z.string().trim().regex(/^(https?:\/\/[^\s?#]+)?$/).transform((s) => s.replace(/\/+$/, '')).default('http://192.168.1.13:8888/geoserver/nkana_water'),
  /** Finds the way by road (OSRM). See lib/directions.ts for the rules of the default one. */
  ROUTING_URL: z.string().trim().url().transform((s) => s.replace(/\/+$/, '')).default('https://routing.openstreetmap.de/routed-car'),
  GIS_USER: z.string().optional(),
  GIS_PASSWORD: z.string().optional(),
  SMS_PROVIDER: z.enum(['none', 'africastalking']).default('none'),
  SMS_USERNAME: z.string().optional(),
  SMS_API_KEY: z.string().optional(),
  SMS_SENDER: z.string().optional(),
}).parse(process.env);

if (env.NODE_ENV === 'production' && (!env.COOKIE_SECURE || env.CORS_ORIGINS.some((o) => !o.startsWith('https://'))))
  throw new Error('Production requires COOKIE_SECURE=true and HTTPS origins');
if (env.SMS_PROVIDER !== 'none' && (!env.SMS_USERNAME || !env.SMS_API_KEY))
  throw new Error('SMS_USERNAME and SMS_API_KEY are needed to send text messages');

export const config = {
  ...env,
  // "npm run phone" lets phones on the same Wi-Fi reach the server. Otherwise only this computer can.
  HOST: process.argv.includes('--phone') ? '0.0.0.0' : env.HOST,
  UPLOAD_DIR: path.resolve(env.UPLOAD_DIR),
  BACKUP_DIR: path.resolve(env.BACKUP_DIR),
};
