/** "0971234567" | "+260971234567" | "971234567" -> "971234567" */
export function normalizePhone(value: string): string {
  let d = value.replace(/\D/g, "");
  if (d.startsWith("260")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return d;
}

/** Zambian mobile numbers start with 9, 7 or 5 (after the leading 0). */
export const isValidPhone = (value: string) => /^[579]\d{8}$/.test(normalizePhone(value));

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

/** Zambian NRC format, e.g. 123456/10/1 */
export const isValidNrc = (value: string) => /^\d{6}\/\d{2}\/\d$/.test(value.trim());

/** "971234567" -> "+260 97 123 4567" */
export function formatPhone(nineDigits: string): string {
  const n = normalizePhone(nineDigits);
  if (n.length !== 9) return nineDigits;
  return `+260 ${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}`;
}

export function parseAmount(value: string): number {
  const n = Number(value.replace(/,/g, "").trim());
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
