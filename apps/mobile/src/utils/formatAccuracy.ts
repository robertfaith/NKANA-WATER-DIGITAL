/** 4.2 -> "Within 5 metres". Rounds up so it never claims to be closer than it is. */
export function formatAccuracy(metres: number): string {
  const whole = Math.max(1, Math.ceil(metres));
  return `Within ${whole} ${whole === 1 ? "metre" : "metres"}`;
}
