// npm run restore -- "C:\path\to\nkana-....dump"
// Restores into a NEW database, so the one in use is never touched.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pgConnection, pgTool } from '../src/lib/backup';

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('Say which backup to restore, for example: npm run restore -- "C:\\Backups\\nkana-2026-12-29.dump"');
  const name = `nkana_restored_${Date.now()}`;
  const env = pgConnection();
  execFileSync(await pgTool('createdb'), [name], { env, stdio: 'inherit' });
  execFileSync(await pgTool('pg_restore'), ['--no-owner', '--exit-on-error', '-d', name, path.resolve(file)], { env, stdio: 'inherit' });
  console.log(`\nRestored into the new database "${name}".`);
  console.log('To use it, put that name in DATABASE_URL in the .env file and start the API again.');
}
main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
