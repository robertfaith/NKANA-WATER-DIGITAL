import { config } from '../config/env';
import { HttpError } from './http';

/**
 * The company's own map server (GeoServer). It holds the properties, branches, accounts and bills.
 * It has no sign-in of its own, so only this server talks to it, never the portal or the mobile app.
 */
export const gisOn = config.GIS_URL !== '';
const unreachable = () => new HttpError(503, "The company's map server could not be reached. Try again in a moment.");

async function ask(service: 'wms' | 'ows', params: Record<string, string>, timeout = 8000): Promise<Response> {
  if (!gisOn) throw unreachable();
  const headers: Record<string, string> = config.GIS_USER
    ? { Authorization: `Basic ${Buffer.from(`${config.GIS_USER}:${config.GIS_PASSWORD ?? ''}`).toString('base64')}` } : {};
  let response: Response;
  try {
    response = await fetch(`${config.GIS_URL}/${service}?${new URLSearchParams(params)}`, { headers, redirect: 'error', signal: AbortSignal.timeout(timeout) });
  } catch {
    throw unreachable();
  }
  if (!response.ok) throw unreachable();
  return response;
}

type Point = [number, number];
interface Feature { geometry: { type: string; coordinates: unknown } | null; properties: Record<string, unknown> }
async function features(service: 'wms' | 'ows', params: Record<string, string>, timeout?: number): Promise<Feature[]> {
  const response = await ask(service, params, timeout);
  // GeoServer reports its own mistakes as XML with status 200
  const data = (await response.json().catch(() => null)) as { features?: Feature[] } | null;
  if (!data?.features) throw unreachable();
  return data.features;
}
const wfs = (typeName: string, extra: Record<string, string>, timeout?: number) =>
  features('ows', { service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: `nkana_water:${typeName}`, outputFormat: 'application/json', srsName: 'EPSG:4326', ...extra }, timeout);

/* ------------------------------------- Branches ------------------------------------ */
/** The names on the map, and what the company calls the branch. Other shapes there are not branches (a hospital, a mine). */
const branchNames: Record<string, string> = {
  INDUSTRIAL: 'Industrial', 'RIVERSIDE AND PARKLANDS': 'Riverside', 'NKANA EAST AND WEST': 'Nkana East', KALULUSHI: 'Kalulushi', NDEKE: 'Ndeke',
  KWACHA: 'Kwacha', CHIMWEMWE: 'Chimwemwe', MINDOLO: 'Mindolo', WUSAKILE: 'Wusakile', GARNETON: 'Garneton', CHAMBISHI: 'Chambishi',
};
export const allBranches = Object.values(branchNames);
export const NO_BRANCH = 'Branch not known';

type Polygon = Point[][];
const polygonsOf = (g: Feature['geometry']): Polygon[] =>
  g?.type === 'MultiPolygon' ? (g.coordinates as Polygon[]) : g?.type === 'Polygon' ? [g.coordinates as Polygon] : [];
const insideRing = ([x, y]: Point, ring: Point[]) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
/** The first ring is the outside, the others are holes. */
const inside = (p: Point, polygons: Polygon[]) => polygons.some(([outer, ...holes]) => outer && insideRing(p, outer) && !holes.some((h) => insideRing(p, h)));

let borders: { at: number; list: { name: string; polygons: Polygon[] }[] } | null = null;
async function branchBorders() {
  if (borders && Date.now() - borders.at < 24 * 3_600_000) return borders.list;
  try {
    const rows = await wfs('Branch', { propertyName: 'name,geom' }, 5000);
    const list = rows.flatMap((f) => {
      const name = branchNames[String(f.properties.name ?? '').trim().toUpperCase()];
      return name ? [{ name, polygons: polygonsOf(f.geometry) }] : [];
    });
    borders = { at: Date.now(), list };
  } catch (error) {
    if (!borders) throw error;
    // Borders hardly ever change, so old ones are fine. Ask again in ten minutes.
    borders.at = Date.now() - 24 * 3_600_000 + 600_000;
  }
  return borders.list;
}
/** Which branch a place belongs to, or null when that cannot be said. */
export async function branchAt(longitude: number, latitude: number): Promise<string | null> {
  if (!gisOn) return null;
  const list = await branchBorders().catch(() => []);
  return list.find((b) => inside([longitude, latitude], b.polygons))?.name ?? null;
}

/* ------------------------------------- Accounts ------------------------------------ */
export interface GisAccount {
  accountNumber: string; name: string; phone: string; email: string; address: string; area: string; branch: string | null;
  meterNumber: string | null; meterStatus: string; category: string; tariff: string;
  openingBalance: number; charges: number; payments: number; balance: number;
  reading: number | null; previousReading: number | null; consumption: number | null; readingDate: string | null; readingNote: string;
  outline: Feature['geometry'];
}
const words = (value: unknown) => String(value ?? '').replace(/\s+/g, ' ').trim();
const number = (value: unknown) => (value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value));

async function toAccount(f: Feature): Promise<GisAccount | null> {
  const p = f.properties;
  const accountNumber = words(p.custkey).toUpperCase();
  if (!accountNumber) return null;
  const ring = polygonsOf(f.geometry)[0]?.[0] ?? [];
  const middle: Point | null = ring.length ? [ring.reduce((s, c) => s + c[0], 0) / ring.length, ring.reduce((s, c) => s + c[1], 0) / ring.length] : null;
  return {
    accountNumber,
    name: [p.title, p.initial, p.surname].map(words).filter(Boolean).join(' ') || `Account ${accountNumber}`,
    phone: words(p.tel_no), email: words(p.email),
    address: [words(p.plotnumber) || words(p.housenumbe), p.streetname, p.areaname].map(words).filter(Boolean).join(', '),
    area: words(p.areaname), branch: middle ? await branchAt(...middle) : null,
    meterNumber: words(p.meter_serial_no).toUpperCase() || null, meterStatus: words(p.meter_status), category: words(p.property_category), tariff: words(p.tariff_description),
    openingBalance: number(p.op_blnce) ?? 0, charges: number(p.cur_charges) ?? 0, payments: number(p.cur_paymnts) ?? 0, balance: number(p.cl_blnce) ?? 0,
    reading: number(p.current_reading) ?? number(p.cr_reading), previousReading: number(p.previous_reading), consumption: number(p.consump),
    readingDate: p.cr_date ? words(p.cr_date).slice(0, 10) : null, readingNote: words(p.descr_msg),
    outline: f.geometry,
  };
}

/** By account number (with or without the zeros in front) or by meter number. Null when the company has no such account. */
export async function findAccount(value: string, timeout?: number): Promise<GisAccount | null> {
  const text = value.trim().toUpperCase();
  // Only letters, numbers and dashes, so nothing typed can change the question we ask
  if (!/^[A-Z0-9/-]{3,30}$/.test(text)) return null;
  const isNumber = /^\d{1,15}$/.test(text);
  const [row] = await wfs('propertyshapefile_combined', { maxFeatures: '1', CQL_FILTER: isNumber ? `account_no=${Number(text)}` : `meter_serial_no='${text}'` }, timeout);
  if (row) return toAccount(row);
  if (!isNumber) return null;
  const [byMeter] = await wfs('propertyshapefile_combined', { maxFeatures: '1', CQL_FILTER: `meter_serial_no='${text}'` }, timeout);
  return byMeter ? toAccount(byMeter) : null;
}

/** The property under a point on the map. */
export async function accountAt(longitude: number, latitude: number): Promise<GisAccount | null> {
  const half = 0.0002;
  const layer = 'nkana_water:propertyshapefile_combined';
  const [row] = await features('wms', {
    SERVICE: 'WMS', VERSION: '1.1.1', REQUEST: 'GetFeatureInfo', LAYERS: layer, QUERY_LAYERS: layer, STYLES: '', SRS: 'EPSG:4326', FEATURE_COUNT: '1',
    BBOX: [longitude - half, latitude - half, longitude + half, latitude + half].join(','), WIDTH: '101', HEIGHT: '101', X: '50', Y: '50',
    FORMAT: 'image/png', INFO_FORMAT: 'application/json',
  });
  return row ? toAccount(row) : null;
}

/* ---------------------------------------- Map -------------------------------------- */
/** Only these can be shown. The layers with payments and debts stay in the company's own GIS. */
export const layers = {
  properties: 'propertyshapefile_addresses',
  branches: 'Branch',
  roads: 'roads',
};
export async function mapPicture(layer: keyof typeof layers, bbox: string, size: number): Promise<Buffer> {
  const response = await ask('wms', {
    SERVICE: 'WMS', VERSION: '1.1.1', REQUEST: 'GetMap', LAYERS: `nkana_water:${layers[layer]}`, STYLES: '', SRS: 'EPSG:3857',
    BBOX: bbox, WIDTH: String(size), HEIGHT: String(size), FORMAT: 'image/png', TRANSPARENT: 'true',
  }, 15_000);
  if (!response.headers.get('content-type')?.startsWith('image/png')) throw unreachable();
  return Buffer.from(await response.arrayBuffer());
}
