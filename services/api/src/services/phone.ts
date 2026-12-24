/** "971234567" -> "+260971234567" */
export const toE164 = (nineDigits: string) => `+260${nineDigits}`;

/** "+260971234567" -> "+260 97****567" */
export function maskPhone(e164: string): string {
  const nine = e164.replace(/\D/g, "").slice(-9);
  return `+260 ${nine.slice(0, 2)}****${nine.slice(-3)}`;
}
