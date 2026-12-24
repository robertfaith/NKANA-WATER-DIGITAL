/** Rounds the top of a chart scale up to a friendly number (e.g. 912 -> 1000, 1.2 -> 1.5). */
export function niceCeil(value: number): number {
  const v = Math.max(value, 1e-9);
  const magnitude = Math.pow(10, Math.floor(Math.log10(v)));
  const normalised = v / magnitude;
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const step = steps.find((s) => s >= normalised) ?? 10;
  return step * magnitude;
}
