import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { legacyMiddleware } from '../build/legacy-tour.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
test('serves untouched engine files and rejects source/configuration access', async (t) => {
  const middleware = legacyMiddleware(root);
  const server = createServer((req, res) => middleware(req, res, () => { res.writeHead(404); res.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const page = await fetch(base + '/tour/index.htm?media-index=28');
  assert.match(page.headers.get('content-type'), /text\/html/);
  assert.equal(await page.text(), await readFile(new URL('../index.htm', import.meta.url), 'utf8'));
  const script = await fetch(base + '/tour/script.js?v=test');
  assert.equal(await script.text(), await readFile(new URL('../script.js', import.meta.url), 'utf8'));
  const svg = await fetch(base + '/tour/assets/image/stairs-down.svg');
  assert.equal(svg.status, 200);
  assert.equal(svg.headers.get('content-type'), 'image/svg+xml');
  for (const path of ['package.json', '.git/config', 'src/main.jsx', 'assets/%2e%2e%2f%2e%2e%2fpackage.json', 'assets/%2e%2e%2fpackage.json', 'assets/%2e%2e%5cpackage.json', 'missing.webp']) {
    assert.equal((await fetch(base + '/tour/' + path)).status, 404, path);
  }
  assert.equal((await fetch(base + '/tour/index.htm', { method: 'POST' })).status, 405);
});
