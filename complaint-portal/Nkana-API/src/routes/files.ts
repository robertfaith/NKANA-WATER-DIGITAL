import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { config } from '../config/env';
import { audit } from '../config/db';
import { authenticate } from '../middleware/auth';

export const files = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
// Check the file's first bytes, not the name or MIME type the client claims.
const types = [
  { ext: 'jpg', magic: [0xff, 0xd8, 0xff] },
  { ext: 'png', magic: [0x89, 0x50, 0x4e, 0x47] },
  { ext: 'pdf', magic: [0x25, 0x50, 0x44, 0x46] },
];

files.post('/', authenticate, upload.single('file'), async (req, res) => {
  const type = types.find((t) => t.magic.every((b, i) => req.file?.buffer[i] === b));
  if (!req.file || !type) return void res.status(400).json({ error: 'Upload a JPG, PNG or PDF up to 5 MB' });
  const name = `${randomUUID()}.${type.ext}`;
  await mkdir(config.UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(config.UPLOAD_DIR, name), req.file.buffer);
  await audit(req, 'FILE_UPLOAD', res.locals.user.id, name);
  res.status(201).json({ name });
});
