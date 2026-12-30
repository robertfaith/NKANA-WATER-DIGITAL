import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { prisma } from '../config/db';
import { config } from '../config/env';

const run = promisify(execFile);
const KEEP = 30;
const DAY = 24 * 3_600_000;

/** Finds pg_dump and pg_restore, including in the normal Windows folder. */
export async function pgTool(name: string): Promise<string> {
  const file = process.platform === 'win32' ? `${name}.exe` : name;
  if (config.PG_BIN_DIR) return path.join(config.PG_BIN_DIR, file);
  if (process.platform === 'win32') {
    const root = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'PostgreSQL');
    const versions = (await readdir(root).catch(() => [])).sort((a, b) => Number(b) - Number(a));
    for (const version of versions) {
      const full = path.join(root, version, 'bin', file);
      if (existsSync(full)) return full;
    }
  }
  return file;
}

/** The password goes in the environment, so it never shows in the list of running programs. */
export function pgConnection() {
  const url = new URL(config.DATABASE_URL);
  return {
    ...process.env,
    PGHOST: url.hostname,
    PGPORT: url.port || '5432',
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGDATABASE: url.pathname.slice(1),
  };
}

const list = async () => (await readdir(config.BACKUP_DIR).catch(() => [])).filter((f) => /^nkana-.*\.dump$/.test(f)).sort();

export async function backup(): Promise<string> {
  await mkdir(path.join(config.BACKUP_DIR, 'photos'), { recursive: true });
  const name = `nkana-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.dump`;
  const target = path.join(config.BACKUP_DIR, name);
  const env = pgConnection();
  try {
    await run(await pgTool('pg_dump'), ['-Fc', '--no-owner', '-f', `${target}.part`], { env });
    // A backup nobody can open is not a backup, so read it back before keeping it
    await run(await pgTool('pg_restore'), ['--list', `${target}.part`], { env, maxBuffer: 20 * 1024 * 1024 });
    await rename(`${target}.part`, target);
  } catch (error) {
    await rm(`${target}.part`, { force: true });
    throw error;
  }

  // Photos never change once saved, so only new ones are copied
  const saved = new Set(await readdir(path.join(config.BACKUP_DIR, 'photos')));
  for (const photo of await readdir(config.UPLOAD_DIR).catch(() => []))
    if (!saved.has(photo)) await copyFile(path.join(config.UPLOAD_DIR, photo), path.join(config.BACKUP_DIR, 'photos', photo));

  for (const old of (await list()).slice(0, -KEEP)) await rm(path.join(config.BACKUP_DIR, old));
  await prisma.auditLog.create({ data: { action: 'BACKUP', detail: name } });
  console.log(`Backup saved: ${target}`);
  return target;
}

export async function backupIfDue() {
  const last = (await list()).at(-1);
  if (last && Date.now() - (await stat(path.join(config.BACKUP_DIR, last))).mtimeMs < DAY) return;
  await backup();
}
