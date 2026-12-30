import { config } from '../config/env';
import { HttpError } from './http';

/**
 * Road routes from an OSRM server. The default one is run by FOSSGIS for everyone: at most one request a
 * second, and only as a small part of a system. For heavier use, run an own OSRM and set ROUTING_URL.
 */
export type Point = [longitude: number, latitude: number];
export interface Step { type: string; modifier?: string; exit?: number; name: string; distance: number; at: Point }
export interface Route { distance: number; duration: number; line: Point[]; steps: Step[] }

const GAP = 1100;
let queue: Promise<unknown> = Promise.resolve();
let waiting = 0;
const saved = new Map<string, { at: number; route: Route }>();

async function ask(from: Point, to: Point): Promise<Route> {
  let data: { code?: string; routes?: { distance: number; duration: number; geometry: { coordinates: Point[] }; legs: { steps: { distance: number; name: string; ref?: string; maneuver: { type: string; modifier?: string; exit?: number; location: Point } }[] }[] }[] } | null;
  try {
    const response = await fetch(`${config.ROUTING_URL}/route/v1/driving/${from.join()};${to.join()}?overview=full&geometries=geojson&steps=true`, {
      headers: { 'User-Agent': 'NkanaWaterDigital/1.0 (staff directions)' },
      signal: AbortSignal.timeout(10_000),
    });
    data = (await response.json().catch(() => null)) as typeof data;
  } catch {
    throw new HttpError(503, 'The route service could not be reached. Check the internet and try again.');
  }
  if (data?.code === 'NoRoute' || data?.code === 'NoSegment') throw new HttpError(404, 'No road was found to this place.');
  const best = data?.routes?.[0];
  if (!best) throw new HttpError(503, 'The route service is busy. Try again in a moment.');
  return {
    distance: best.distance,
    duration: best.duration,
    line: best.geometry.coordinates,
    steps: best.legs.flatMap((leg) => leg.steps.map((s) => ({
      type: s.maneuver.type, modifier: s.maneuver.modifier, exit: s.maneuver.exit, name: s.name || s.ref || '', distance: s.distance, at: s.maneuver.location,
    }))),
  };
}

export async function findRoute(from: Point, to: Point): Promise<Route> {
  // About ten metres, so small movements of the GPS do not ask again
  const [a, b] = [from, to].map((p) => p.map((n) => Number(n.toFixed(4))) as Point);
  const key = `${a};${b}`;
  const known = saved.get(key);
  if (known && Date.now() - known.at < 6 * 3_600_000) return known.route;
  if (waiting >= 8) throw new HttpError(503, 'Many people are asking for a route. Try again in a moment.');
  waiting++;
  const mine = queue.then(() => ask(from, to));
  queue = mine.catch(() => undefined).then(() => new Promise((done) => setTimeout(done, GAP)));
  try {
    const route = await mine;
    if (saved.size > 500) saved.clear();
    saved.set(key, { at: Date.now(), route });
    return route;
  } finally {
    waiting--;
  }
}
