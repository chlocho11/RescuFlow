import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { assembleHosting } from './build-hosting.mjs';

test('assembles both existing builds with Admin isolated below /admin', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rescuflow-hosting-'));
  try {
    for (const app of ['user-web', 'admin-web']) await mkdir(join(root, app, 'dist', 'assets'), { recursive: true });
    await writeFile(join(root, 'user-web/dist/index.html'), 'USER');
    await writeFile(join(root, 'user-web/dist/citizen-push-worker.js'), 'WORKER');
    await writeFile(join(root, 'user-web/dist/manifest.webmanifest'), '{}');
    await writeFile(join(root, 'user-web/dist/assets/user.js'), 'USER SCRIPT');
    await writeFile(join(root, 'admin-web/dist/index.html'), 'ADMIN');
    await writeFile(join(root, 'admin-web/dist/assets/admin.js'), 'ADMIN SCRIPT');
    const result = await assembleHosting(root);
    assert.equal(await readFile(join(result, 'index.html'), 'utf8'), 'USER');
    assert.equal(await readFile(join(result, 'admin/index.html'), 'utf8'), 'ADMIN');
    assert.equal(await readFile(join(result, 'admin/assets/admin.js'), 'utf8'), 'ADMIN SCRIPT');
    assert.equal(await readFile(join(result, 'citizen-push-worker.js'), 'utf8'), 'WORKER');
    await writeFile(join(result, 'old.txt'), 'OLD');
    await assembleHosting(root);
    await assert.rejects(readFile(join(result, 'old.txt')));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('missing builds fail before replacing the previous assembled site', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rescuflow-hosting-'));
  try {
    await mkdir(join(root, '.hosting-site'), { recursive: true });
    await writeFile(join(root, '.hosting-site/index.html'), 'PREVIOUS');
    await assert.rejects(assembleHosting(root), /Build/);
    assert.equal(await readFile(join(root, '.hosting-site/index.html'), 'utf8'), 'PREVIOUS');
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('Firebase rewrites preserve Admin routes before the User SPA and disable worker caching', async () => {
  const config = JSON.parse(await readFile(new URL('../firebase.json', import.meta.url), 'utf8'));
  assert.equal(config.hosting.public, '.hosting-site');
  assert.deepEqual(config.hosting.rewrites.map(row => row.destination), ['/admin/index.html', '/admin/index.html', '/index.html']);
  assert.equal(config.hosting.rewrites[0].source, '/admin');
  assert.equal(config.hosting.rewrites[1].source, '/admin/**');
  const worker = config.hosting.headers.find(row => row.source === '/citizen-push-worker.js');
  assert.ok(worker.headers.some(header => header.key === 'Cache-Control' && header.value.includes('no-store')));
  assert.ok(config.functions && config.firestore && config.storage && config.emulators);
});

test('manifest uses same-origin standalone app, existing art and correctly sized PNG icons', async () => {
  const manifest = JSON.parse(await readFile(new URL('../user-web/public/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.start_url, '/'); assert.equal(manifest.scope, '/'); assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.icons.length, 2);
  const html = await readFile(new URL('../user-web/index.html', import.meta.url), 'utf8');
  assert.match(html, /rel="manifest" href="\/manifest.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon" sizes="180x180"/);
  for (const icon of [...manifest.icons, { src: '/app-icons/apple-touch-icon.png', sizes: '180x180' }]) {
    assert.ok(icon.src.startsWith('/app-icons/'));
    const file = await readFile(new URL(`../user-web/public${icon.src}`, import.meta.url));
    const size = Number(icon.sizes.split('x')[0]);
    assert.equal(file.subarray(1, 4).toString(), 'PNG');
    assert.equal(file.readUInt32BE(16), size); assert.equal(file.readUInt32BE(20), size);
  }
});

test('SPA routes revalidate the document while hashed assets keep immutable caching', async () => {
  const config=JSON.parse(await readFile(new URL('../firebase.json',import.meta.url),'utf8'));
  const global=config.hosting.headers.find(rule=>rule.source==='**');
  assert.ok(global.headers.some(header=>header.key==='Cache-Control'&&header.value==='no-cache, max-age=0'));
  const assets=config.hosting.headers.find(rule=>rule.source==='**/assets/**');
  assert.ok(assets.headers.some(header=>header.key==='Cache-Control'&&header.value.includes('immutable')));
});
