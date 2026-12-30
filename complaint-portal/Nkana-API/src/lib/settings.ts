import { prisma } from '../config/db';
import { allBranches } from './gis';

export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';

/** Except the branches, EXAMPLE values until the company gives its own. System administrators change them in the portal. */
export const defaults = {
  /** Hours allowed to resolve a complaint. */
  sla: { Critical: 24, High: 48, Medium: 120, Low: 240 } as Record<Priority, number>,
  /** Cubic metres of water lost per hour, by type of leak. */
  leakRates: {
    'Burst main pipe': 20,
    'Leaking pipe on the street': 3,
    'Leaking meter or meter box': 0.3,
    'Leaking valve or hydrant': 1,
    Other: 1,
  } as Record<string, number>,
  /** Kwacha per cubic metre. */
  tariff: 10,
  branches: allBranches,
};
export type Settings = typeof defaults;

export async function getSettings(): Promise<Settings> {
  const rows = await prisma.setting.findMany();
  return { ...defaults, ...Object.fromEntries(rows.map((row) => [row.key, row.value])) } as Settings;
}

export const saveSetting = <K extends keyof Settings>(key: K, value: Settings[K]) =>
  prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
