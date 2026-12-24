const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type ReferencePrefix = "PAY" | "CMP" | "LEK" | "APP";

/** Demonstration reference, e.g. NWD-PAY-20261220-K7M2Q */
export function generateReference(prefix: ReferencePrefix): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  let suffix = "";
  for (let i = 0; i < 5; i++) suffix += CHARS[Math.floor(Math.random() * CHARS.length)];
  return `NWD-${prefix}-${ymd}-${suffix}`;
}

/** 20-digit demonstration token in groups of four. Not a real meter token. */
export function generateDemoToken(): string {
  const groups: string[] = [];
  for (let i = 0; i < 5; i++) groups.push(String(Math.floor(Math.random() * 10000)).padStart(4, "0"));
  return groups.join(" ");
}
