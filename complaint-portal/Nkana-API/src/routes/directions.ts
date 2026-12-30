import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { findRoute, type Point } from '../lib/directions';

/** Directions for staff. It goes through this server, so the route service never sees whose phone it is. */
export const directions = Router();
const point = z.string().regex(/^-?\d{1,3}(\.\d+)?,-?\d{1,2}(\.\d+)?$/).transform((text) => text.split(',').map(Number) as Point)
  .refine(([longitude, latitude]) => longitude > 21 && longitude < 34 && latitude > -19 && latitude < -8, 'This place is outside Zambia.');

directions.use(rateLimit({ windowMs: 15 * 60_000, limit: 150, keyGenerator: (_req, res) => res.locals.user.id, message: { error: 'Too many routes. Please wait a few minutes.' } }));
directions.get('/', async (req, res) => {
  const { from, to } = z.object({ from: point, to: point }).parse(req.query);
  res.set('Cache-Control', 'no-store').json(await findRoute(from, to));
});
