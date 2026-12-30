import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Employee } from '@prisma/client';
import { HttpError } from './http';

/** How long a temporary password works. */
export const TEMPORARY_DAYS = 3;

// Without 0/O, 1/I/L and similar, because people read these out or write them down
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const temporaryPassword = () =>
  Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('')).join('-');

export const hashPassword = (password: string) => bcrypt.hash(password, 12);

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const common = ['password', 'qwerty', '12345', 'nkana', 'welcome', 'letmein', 'abc123', 'zambia'];

/** Long is what matters. Names, staff IDs and well-known words are the first things people guess. */
export function checkNewPassword(password: string, person: Pick<Employee, 'name' | 'email' | 'staffId'>) {
  if (password.length < 10) throw new HttpError(400, 'Use at least 10 characters.');
  if (Buffer.byteLength(password) > 72) throw new HttpError(400, 'That password is too long.');
  // Take out everything easy to guess, and see how much is left
  let left = plain(password);
  for (const word of [...common, ...person.name.split(' '), person.email.split('@')[0], person.staffId ?? ''].map(plain))
    if (word.length > 2) left = left.split(word).join('');
  if (new Set(left).size < 5) throw new HttpError(400, 'That is too easy to guess. Try three or four words that do not belong together.');
}
