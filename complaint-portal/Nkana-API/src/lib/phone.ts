import { HttpError } from './http';

/** Zambian mobile numbers, however they are typed, as +260XXXXXXXXX. */
export function toE164(input: string): string {
  const digits = input.replace(/\D/g, '').replace(/^00/, '').replace(/^260/, '').replace(/^0/, '');
  if (!/^[579]\d{8}$/.test(digits)) throw new HttpError(400, 'Enter a valid Zambian mobile number.');
  return `+260${digits}`;
}

export const localDigits = (phone: string) => phone.replace(/^\+260/, '');
export const maskPhone = (phone: string) => `${phone.slice(0, 6)}****${phone.slice(-3)}`;
