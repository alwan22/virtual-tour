import assert from 'node:assert/strict';
import { access, readdir, readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { engineEntries, engineSource, publicThumbnails } from '../build/tour-engine.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
let files = 0;
let bytes = 0;
async function compare(relative) {
  const original = engineSource(root, relative);
  if ((await stat(original)).isDirectory()) {
    for (const entry of await readdir(original)) await compare(relative + '/' + entry);
    return;
  }
  const source = await readFile(original);
  const output = await readFile(resolve(root, 'dist/tour', relative));
  assert.ok(source.equals(output), 'Engine asset changed during build: ' + relative);
  files++;
  bytes += source.length;
}
for (const entry of engineEntries) await compare(entry);
assert.deepEqual(await readFile(resolve(root, 'dist/index.htm')), await readFile(resolve(root, 'dist/index.html')));
for (const file of publicThumbnails) {
  assert.deepEqual(await readFile(engineSource(root, file)), await readFile(resolve(root, 'dist', file)), 'Public thumbnail changed: ' + file);
}
const shell = await readFile(resolve(root, 'dist/index.html'), 'utf8');
assert.ok(shell.includes('id="root"'));
assert.ok(!shell.includes('src="script.js'), 'Legacy engine must run only inside the iframe');
for (const file of ['sidebar.js','live-map.js','promo-video.js','brochure-gallery.js','preloader.js']) {
  await assert.rejects(access(resolve(root, 'dist/tour', file)), 'Removed UI script was bundled: ' + file);
}
console.log('Verified ' + files + ' unchanged engine files (' + Math.round(bytes / 1024 / 1024) + ' MiB), plus index.htm compatibility.');
