import { cp, lstat, mkdir, readFile, readdir, realpath, rename, rm, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

async function checkedBuild(path, required) {
  const build = await lstat(path).catch(() => null);
  if (!build?.isDirectory() || build.isSymbolicLink()) throw Error(`Build missing or invalid: ${path}. Build both applications first.`);
  for (const name of required) {
    if (!(await stat(join(path, name)).catch(() => null))?.isFile()) throw Error(`Build missing: ${path}. Build both applications first.`);
  }
  async function inspect(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.isSymbolicLink() || entry.name.startsWith('.env') || /(?:service-account|credentials).*\.json$/i.test(entry.name)) {
        throw Error('Build contains a prohibited file or symbolic link.');
      }
      if (entry.isDirectory()) await inspect(join(directory, entry.name));
    }
  }
  await inspect(path);
}

/** Assemble existing builds only. Does not build, deploy, modify secrets or fetch data. */
export async function assembleHosting(workspace = fileURLToPath(new URL('..', import.meta.url))) {
  const root = await realpath(resolve(workspace));
  const user = join(root, 'user-web', 'dist'), admin = join(root, 'admin-web', 'dist');
  await checkedBuild(user, ['index.html', 'citizen-push-worker.js', 'manifest.webmanifest']);
  await checkedBuild(admin, ['index.html']);
  // Only these fixed, absolute children of the checked root are removed/replaced.
  const target = join(root, '.hosting-site'), staging = join(root, `.hosting-site-stage-${randomUUID()}`);
  if (dirname(target) !== root || dirname(staging) !== root) throw Error('Invalid hosting output path.');
  try {
    await mkdir(staging);
    await cp(user, staging, { recursive: true });
    await cp(admin, join(staging, 'admin'), { recursive: true });
    await readFile(join(staging, 'index.html')); await readFile(join(staging, 'admin', 'index.html'));
    await rm(target, { recursive: true, force: true });
    await rename(staging, target);
    return target;
  } finally { await rm(staging, { recursive: true, force: true }); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(`Assembled Firebase Hosting files: ${await assembleHosting()}`); }
  catch (error) { console.error(error instanceof Error ? error.message : 'Hosting assembly failed.'); process.exitCode = 1; }
}
