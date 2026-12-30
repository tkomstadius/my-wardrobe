// Backs up the database and all photos to a local folder. Reads from Supabase, never writes to it.
// Usage: pnpm backup   (see "Backups" in CLAUDE.md for setup and restore notes)

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import postgres from 'postgres';

const BUCKET = 'wardrobe-images';
const PARALLEL_DOWNLOADS = 6;
const BACKUP_DIR = process.env.BACKUP_DIR || join(homedir(), 'Backups', 'my-wardrobe');
const { DATABASE_URL, VITE_SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;

if (!DATABASE_URL || !VITE_SUPABASE_URL) {
  console.error('DATABASE_URL and VITE_SUPABASE_URL must be set in .env');
  process.exit(1);
}

// Passed as environment variables so the password never shows up in the process list.
const url = new URL(DATABASE_URL);
const pgEnv = {
  PGHOST: url.hostname,
  PGPORT: url.port || '5432',
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGDATABASE: url.pathname.slice(1) || 'postgres',
  PGSSLMODE: 'require',
};

const sql = postgres(DATABASE_URL, { max: 1, ssl: 'require' });

/** Finds a pg_dump at least as new as the server (older ones refuse to run), or uses Docker. */
function findPgTools(serverMajor) {
  const dirs = [
    '/opt/homebrew/opt/libpq/bin',
    `/opt/homebrew/opt/postgresql@${serverMajor}/bin`,
    '/opt/homebrew/bin',
  ];
  for (const dir of dirs) {
    const bin = join(dir, 'pg_dump');
    if (!existsSync(bin)) continue;
    const version = execFileSync(bin, ['--version'], { encoding: 'utf8' });
    if (Number(version.match(/(\d+)\./)?.[1]) >= serverMajor) {
      return (tool, args, input) => run(join(dir, tool), args, input);
    }
  }
  if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status === 0) {
    const envArgs = Object.keys(pgEnv).flatMap((name) => ['-e', name]);
    return (tool, args, input) =>
      run(
        'docker',
        ['run', '--rm', '-i', ...envArgs, `postgres:${serverMajor}`, tool, ...args],
        input,
      );
  }
  throw new Error(
    `Needs pg_dump ${serverMajor} or newer. Run "brew install postgresql@${serverMajor}" or start Docker.`,
  );
}

function run(command, args, input) {
  return execFileSync(command, args, {
    input,
    env: { ...process.env, ...pgEnv },
    maxBuffer: 1024 ** 3,
    stdio: ['pipe', 'pipe', 'inherit'],
  });
}

async function writePrivate(path, data) {
  await mkdir(dirname(path), { recursive: true });
  // Written under a temporary name first, so an interrupted run can't leave a half-written file.
  await writeFile(`${path}.partial`, data, { mode: 0o600 });
  await rename(`${path}.partial`, path);
}

async function backupDatabase() {
  const [{ version }] = await sql`select current_setting('server_version_num')::int as version`;
  const pg = findPgTools(Math.floor(version / 10000));
  const dir = join(BACKUP_DIR, 'database', new Date().toISOString().replace(/[:.]/g, '-'));
  const counts = {
    wardrobe_items: (await sql`select count(*)::int as n from public.wardrobe_items`)[0].n,
    outfits: (await sql`select count(*)::int as n from public.outfits`)[0].n,
  };

  const dump = pg('pg_dump', ['--format=custom', '--no-owner', '--schema=public']);
  // Accounts: items belong to a user id, so a restore into a new project needs the same ids.
  const accounts = pg('pg_dump', [
    '--data-only',
    '--column-inserts',
    '--table=auth.users',
    '--table=auth.identities',
  ]);
  // Photo access rules were created in the dashboard, so no migration contains them.
  const photoRules = pg('pg_dump', ['--schema-only', '--no-owner', '--table=storage.objects']);

  // Read the rows back out of the dump, rather than trusting that pg_dump exiting cleanly is enough.
  for (const [table, expected] of Object.entries(counts)) {
    const text = pg('pg_restore', ['--data-only', `--table=${table}`, '--file=-'], dump).toString();
    const rows = text.match(/^COPY .*? FROM stdin;\n([\s\S]*?)^\\\.$/m)?.[1] ?? '';
    const actual = rows.split('\n').length - 1;
    if (actual !== expected) {
      throw new Error(`${table}: the backup has ${actual} rows but the database has ${expected}`);
    }
    console.log(`  ${table}: ${actual} rows, verified`);
  }

  await writePrivate(join(dir, 'wardrobe.dump'), dump);
  await writePrivate(join(dir, 'accounts.sql'), accounts);
  await writePrivate(join(dir, 'photo-access-rules.sql'), photoRules);
  console.log(`  Saved to ${dir}`);
}

async function backupPhotos() {
  if (!SUPABASE_SECRET_KEY) {
    throw new Error('SUPABASE_SECRET_KEY is missing from .env, so photos were NOT backed up');
  }
  const photosDir = resolve(BACKUP_DIR, 'photos');
  const manifestPath = join(BACKUP_DIR, 'photos.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(await readFile(manifestPath, 'utf8')) : {};

  const photos = await sql`
    select name, metadata->>'eTag' as etag, (metadata->>'size')::int as size
    from storage.objects where bucket_id = ${BUCKET} order by name`;

  const queue = [];
  for (const photo of photos) {
    const path = resolve(photosDir, photo.name);
    if (!path.startsWith(photosDir + sep)) throw new Error(`Unexpected photo path: ${photo.name}`);
    const localSize = existsSync(path) ? (await stat(path)).size : -1;
    if (localSize !== photo.size || manifest[photo.name] !== photo.etag) {
      queue.push({ ...photo, path });
    }
  }
  console.log(`  ${photos.length} photos, ${queue.length} new or changed`);

  const failed = [];
  const worker = async () => {
    for (let photo = queue.shift(); photo; photo = queue.shift()) {
      try {
        const name = photo.name.split('/').map(encodeURIComponent).join('/');
        const response = await fetch(`${VITE_SUPABASE_URL}/storage/v1/object/${BUCKET}/${name}`, {
          headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length !== photo.size) {
          throw new Error(`got ${bytes.length} bytes, expected ${photo.size}`);
        }
        await writePrivate(photo.path, bytes);
        manifest[photo.name] = photo.etag;
      } catch (error) {
        failed.push(`${photo.name}: ${error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, worker));
  await writePrivate(manifestPath, JSON.stringify(manifest, null, 2));

  if (failed.length > 0) {
    throw new Error(`${failed.length} photos failed:\n    ${failed.slice(0, 5).join('\n    ')}`);
  }
  console.log(`  Saved to ${photosDir}`);
}

await mkdir(BACKUP_DIR, { recursive: true });
await chmod(BACKUP_DIR, 0o700);

for (const [label, backup] of [
  ['Database', backupDatabase],
  ['Photos', backupPhotos],
]) {
  console.log(label);
  try {
    await backup();
  } catch (error) {
    console.error(`  FAILED: ${error.message}`);
    process.exitCode = 1;
  }
}
await sql.end();
console.log(process.exitCode ? '\nBackup is INCOMPLETE, see above.' : '\nBackup complete.');
