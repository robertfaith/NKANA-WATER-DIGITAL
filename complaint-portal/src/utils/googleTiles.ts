import type { LatLngBounds } from "leaflet";

/**
 * Google's official map pictures (Map Tiles API). They need the company's own key:
 *   VITE_GOOGLE_MAPS_KEY=...   in complaint-portal/.env, then start the portal again.
 * Anyone using the portal can see this key, so limit it in Google Cloud to the portal's
 * address and to the Map Tiles API only.
 */
const KEY: string = (import.meta.env.VITE_GOOGLE_MAPS_KEY ?? "").trim();
export const hasGoogleKey = KEY !== "";

export type GoogleView = "roads" | "satellite" | "satelliteRoads";

interface Session {
  session: string;
  /** Seconds since 1970, as text. */
  expiry: string;
}

const requests: Record<GoogleView, object> = {
  roads: { mapType: "roadmap" },
  satellite: { mapType: "satellite" },
  satelliteRoads: { mapType: "satellite", layerTypes: ["layerRoadmap"], overlay: false },
};

/** Google said no. The message tells an administrator what to fix. */
export class GoogleRefusal extends Error {}

function explain(answer: string): string {
  if (/BILLING/i.test(answer)) return "Google needs a billing account on the project.";
  if (/SERVICE_DISABLED|has not been used|is disabled/i.test(answer)) return "Switch on the Map Tiles API in Google Cloud, then wait a few minutes.";
  if (/REFERRER|referer/i.test(answer)) return `Allow ${window.location.origin}/* in the key's website restrictions.`;
  if (/SERVICE_BLOCKED|are blocked/i.test(answer)) return "Allow the Map Tiles API in the key's API restrictions.";
  if (/API_KEY_INVALID|API key not valid|expired/i.test(answer)) return "The Google Maps key is not correct.";
  if (/RESOURCE_EXHAUSTED|quota/i.test(answer)) return "The limit for Google maps has been reached.";
  return "Check the Google Maps key and its billing.";
}

const sessions = new Map<GoogleView, Session>();

/** Google gives a pass for each kind of map. It lasts about two weeks, so it is used again until then. */
export async function openGoogleView(view: GoogleView): Promise<string> {
  const saved = sessions.get(view);
  if (saved && Number(saved.expiry) * 1000 > Date.now() + 3_600_000) return saved.session;

  const response = await fetch(`https://tile.googleapis.com/v1/createSession?key=${encodeURIComponent(KEY)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...requests[view], language: "en-GB", region: "ZM" }),
  });
  if (!response.ok) throw new GoogleRefusal(explain(await response.text()));
  const session = (await response.json()) as Session;
  sessions.set(view, session);
  return session.session;
}

export const tileUrl = (session: string) =>
  `https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${encodeURIComponent(session)}&key=${encodeURIComponent(KEY)}`;

/** Google requires the owners of the pictures on screen to be named on the map. */
export async function getCopyright(session: string, bounds: LatLngBounds, zoom: number): Promise<string> {
  const query = new URLSearchParams({
    session,
    key: KEY,
    zoom: String(Math.round(zoom)),
    north: String(bounds.getNorth()),
    south: String(bounds.getSouth()),
    east: String(bounds.getEast()),
    west: String(bounds.getWest()),
  });
  const response = await fetch(`https://tile.googleapis.com/tile/v1/viewport?${query}`);
  if (!response.ok) return "";
  return ((await response.json()) as { copyright?: string }).copyright ?? "";
}

/** Opens the same place in Google Maps itself. This is free and needs no key. */
export const satelliteUrl = (latitude: number, longitude: number, zoom: number) =>
  `https://www.google.com/maps/@?api=1&map_action=map&center=${latitude.toFixed(6)},${longitude.toFixed(6)}&zoom=${Math.min(21, Math.round(zoom))}&basemap=satellite`;
