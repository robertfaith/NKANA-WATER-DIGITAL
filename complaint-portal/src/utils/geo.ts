import type { Complaint } from "../types/complaints";

export interface Point {
  latitude: number;
  longitude: number;
}

export function metresBetween(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const x = (b.longitude - a.longitude) * rad * Math.cos(((a.latitude + b.latitude) / 2) * rad);
  const y = (b.latitude - a.latitude) * rad;
  return Math.hypot(x, y) * 6_371_000;
}

/** The way there, on our own map. */
export const directionsPath = ({ latitude, longitude }: Point, name = "") =>
  `/directions?${new URLSearchParams({ to: `${latitude.toFixed(6)},${longitude.toFixed(6)}`, name })}`;

const NEAR_METRES = 75;

/** Open reports of the same kind close to this one. A person still decides whether they are the same. */
export function likelySame(complaint: Complaint, all: Complaint[]) {
  const { gps } = complaint;
  if (!gps) return [];
  return all
    .filter(
      (other) =>
        other.id !== complaint.id && other.kind === complaint.kind && other.gps && other.status !== "Resolved" &&
        !other.submission && other.duplicates.length === 0
    )
    .map((other) => ({ complaint: other, metres: metresBetween(gps, other.gps!) }))
    .filter(({ metres }) => metres <= NEAR_METRES)
    .sort((a, b) => a.metres - b.metres);
}

export interface HotSpot extends Point {
  complaints: Complaint[];
}

/** Places where three or more leaks were reported within 150 m: the pipe itself may need replacing. */
export function findHotSpots(leaks: Complaint[]): HotSpot[] {
  const left = leaks.filter((leak) => leak.gps);
  const spots: HotSpot[] = [];
  while (left.length > 0) {
    // Start from the leak with the most neighbours
    const groups = left.map((leak) => left.filter((other) => metresBetween(leak.gps!, other.gps!) <= 150));
    const biggest = groups.reduce((a, b) => (b.length > a.length ? b : a));
    if (biggest.length < 3) break;
    const mean = (key: keyof Point) => biggest.reduce((sum, leak) => sum + leak.gps![key], 0) / biggest.length;
    spots.push({ latitude: mean("latitude"), longitude: mean("longitude"), complaints: biggest });
    for (const leak of biggest) left.splice(left.indexOf(leak), 1);
  }
  return spots;
}
