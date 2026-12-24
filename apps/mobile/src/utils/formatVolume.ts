/** 612 -> "612 L", 1500 -> "1.5 m³", 19000 -> "19 m³" */
export function formatVolume(litres: number): string {
  const rounded = Math.round(Math.max(0, litres));
  if (rounded < 1000) return `${rounded} L`;
  const m3 = Math.round((rounded / 1000) * 10) / 10;
  return `${Number.isInteger(m3) ? m3 : m3.toFixed(1)} m³`;
}
