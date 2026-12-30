import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Response } from 'express';
import multer from 'multer';
import { config } from '../config/env';
import { HttpError } from './http';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 2, fields: 20, fieldSize: 10_000 },
});

/** NRC copies, title deeds and so on. */
export const uploadDocuments = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 3, fields: 20, fieldSize: 10_000 },
});

// Check the file's first bytes, not the name or type the phone claims
const extensionOf = (b: Buffer) =>
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg'
  : b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) ? 'png'
  : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp'
  : null;

export async function savePhoto(file: Express.Multer.File): Promise<string> {
  const extension = extensionOf(file.buffer);
  if (!extension) throw new HttpError(400, 'The attachment must be a photo (JPG, PNG or WebP).');
  const name = `${randomUUID()}.${extension}`;
  await mkdir(config.UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(config.UPLOAD_DIR, name), file.buffer);
  return name;
}

export async function saveDocument(file: Express.Multer.File): Promise<string> {
  if (file.buffer.toString('latin1', 0, 5) !== '%PDF-') {
    if (!extensionOf(file.buffer)) throw new HttpError(400, 'Documents must be a PDF or a photo (JPG, PNG or WebP).');
    return savePhoto(file);
  }
  const name = `${randomUUID()}.pdf`;
  await mkdir(config.UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(config.UPLOAD_DIR, name), file.buffer);
  return name;
}

/** Holds NRC numbers and addresses, so the browser may not keep a copy. PDFs are downloaded, never opened as a page. */
export function sendDocument(res: Response, file: string, name: string) {
  res.set({ 'Cross-Origin-Resource-Policy': 'same-site', 'Cache-Control': 'no-store' });
  if (file.endsWith('.pdf')) res.attachment(name);
  res.sendFile(path.basename(file), { root: config.UPLOAD_DIR, cacheControl: false });
}

export function sendPhoto(res: Response, file: string) {
  // The portal runs on another port, so its pages must be allowed to show the picture
  res.set({ 'Cross-Origin-Resource-Policy': 'same-site', 'Cache-Control': 'private, max-age=86400' });
  res.sendFile(path.basename(file), { root: config.UPLOAD_DIR });
}
