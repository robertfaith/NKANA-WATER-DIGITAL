import type { PortalSettings } from "../data/settingsStore";
import type { Complaint } from "../types/complaints";

const HOUR = 3_600_000;

/** Cubic metres a leak loses in an hour. An estimate from the rates in Priorities & SLA, not a measurement. */
export const hourlyLoss = (leak: Complaint, settings: PortalSettings) =>
  settings.leakRates[leak.subject] ?? settings.leakRates.Other ?? 0;

export function waterFigures(leaks: Complaint[], settings: PortalSettings, now: number) {
  let lostM3 = 0;
  let stoppedPerDay = 0;
  let losingPerDay = 0;
  for (const leak of leaks) {
    const rate = hourlyLoss(leak, settings);
    const end = leak.resolvedAt ? new Date(leak.resolvedAt).getTime() : now;
    lostM3 += (rate * Math.max(0, end - new Date(leak.receivedAt).getTime())) / HOUR;
    if (leak.status === "Resolved") stoppedPerDay += rate * 24;
    else losingPerDay += rate * 24;
  }
  const kwacha = (m3: number) => m3 * settings.tariff;
  return { lostM3, stoppedPerDay, losingPerDay, stoppedKwacha: kwacha(stoppedPerDay), losingKwacha: kwacha(losingPerDay), lostKwacha: kwacha(lostM3) };
}

export const formatM3 = (value: number) => `${Math.round(value).toLocaleString("en-GB")} m³`;
export const formatKwacha = (value: number) => `K${Math.round(value).toLocaleString("en-GB")}`;
