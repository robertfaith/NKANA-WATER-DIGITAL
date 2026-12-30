import { createServer } from 'node:http';
import { deflateSync, crc32 } from 'node:zlib';

/** Made-up accounts, in the same shape as the company's map server. */
const square = (x: number, y: number, r: number) => [[[[x - r, y - r, 0], [x + r, y - r, 0], [x + r, y + r, 0], [x - r, y + r, 0], [x - r, y - r, 0]]]];
const branches = [
  { name: 'LICSU', at: [28.25, -12.79, 0.004] },
  { name: 'CHIMWEMWE ', at: [28.25, -12.79, 0.015] },
  { name: 'NKANA EAST AND WEST', at: [28.21, -12.83, 0.018] },
  { name: 'MOPANI COPPER MINE', at: [28.1, -12.9, 0.01] },
] as const;
const base = { plotnumber: '12', housenumbe: null, streetname: 'Test Street', areaname: 'Test Area', tel_no: '0977000111', email: null, title: 'MR', initial: 'T', surname: 'PRETEND', op_blnce: 100, cur_charges: 250.5, cur_paymnts: 50, cl_blnce: 300.5, cr_date: '2026-11-20T00:00:00Z', consump: 14, descr_msg: 'Accepted', meter_status: 'Metered', property_category: 'Domestic', tariff_description: 'Domestic', current_reading: 514, previous_reading: 500 };
export const accounts = [
  { ...base, account_no: 7001001, custkey: '0007001001', meter_serial_no: 'PM-551', at: [28.251, -12.791] },
  { ...base, account_no: 7001002, custkey: '0007001002', meter_serial_no: 'PM-552', surname: 'NOPHONE', tel_no: 'NONE', at: [28.212, -12.831] },
];
const feature = ({ at, ...properties }: (typeof accounts)[number]) => ({ type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: square(at[0], at[1], 0.0003) }, properties });

/** A see-through blue picture with an edge, so a person can see where each one is. */
const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(8);
  out.writeUInt32BE(data.length);
  out.writeUInt32BE(crc32(body), 4);
  return Buffer.concat([out.subarray(0, 4), body, out.subarray(4)]);
};
const size = 256;
const pixels = Buffer.alloc(size * (size * 4 + 1));
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (x % 64 < 2 || y % 64 < 2) pixels.set([11, 59, 156, 160], y * (size * 4 + 1) + 1 + x * 4);
const head = Buffer.from([0, 0, 1, 0, 0, 0, 1, 0, 8, 6, 0, 0, 0]);
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);

export const asked: string[] = [];
export const pretendGis = createServer((req, res) => {
  asked.push(decodeURIComponent(req.url!));
  if (req.url!.startsWith('/route/')) {
    const [from, to] = /driving\/([^?]+)/.exec(req.url!)![1].split(';').map((p) => p.split(',').map(Number));
    const corner = [to[0], from[1]];
    if (to[1] > -9) return res.setHeader('Content-Type', 'application/json').end(JSON.stringify({ code: 'NoRoute' }));
    const metres = (a: number[], b: number[]) => Math.hypot((b[0] - a[0]) * 108_600, (b[1] - a[1]) * 111_200);
    const [one, two] = [metres(from, corner), metres(corner, to)];
    const step = (type: string, location: number[], name: string, distance: number, modifier?: string) => ({ distance, name, maneuver: { type, modifier, location } });
    return res.setHeader('Content-Type', 'application/json').end(JSON.stringify({ code: 'Ok', routes: [{ distance: one + two, duration: (one + two) / 8, geometry: { coordinates: [from, corner, to] }, legs: [{ steps: [step('depart', from, 'Test Road', one, 'right'), step('turn', corner, 'School Street', two, 'left'), step('arrive', to, '', 0)] }] }] }));
  }
  const q = new URL(req.url!, 'http://gis').searchParams;
  const get = (name: string) => q.get(name) ?? q.get(name.toUpperCase()) ?? '';

  const json = (features: unknown[]) => res.setHeader('Content-Type', 'application/json').end(JSON.stringify({ type: 'FeatureCollection', features }));
  if (get('request') === 'GetMap') return res.setHeader('Content-Type', 'image/png').end(png);
  if (get('request') === 'GetFeatureInfo') {
    const [x1, y1, x2, y2] = get('bbox').split(',').map(Number);
    const [x, y] = [(x1 + x2) / 2, (y1 + y2) / 2];
    return json(accounts.filter((a) => Math.abs(a.at[0] - x) < 0.0003 && Math.abs(a.at[1] - y) < 0.0003).map(feature));
  }
  if (get('typeName') === 'nkana_water:Branch')
    return json(branches.map((b) => ({ type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: square(b.at[0], b.at[1], b.at[2]) }, properties: { name: b.name } })));
  const [, field, value] = /^(\w+)='?([^']*)'?$/.exec(get('CQL_FILTER')) ?? [];
  return json(accounts.filter((a) => String(a[field as 'custkey']) === value).map(feature));
});
if (process.argv[1]?.endsWith('pretendGis.ts')) pretendGis.listen(18888, '127.0.0.1');
