import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tourMiddleware, shellEntryRedirect, featureStyles, publicThumbnailMiddleware, publicThumbnails } from '../build/tour-engine.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
test('serves untouched engine files and rejects source/configuration access', async (t) => {
  const middleware = tourMiddleware(root);
  const server = createServer((req, res) => middleware(req, res, () => { res.writeHead(404); res.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const page = await fetch(base + '/tour/index.htm?media-index=28');
  assert.match(page.headers.get('content-type'), /text\/html/);
  assert.equal(await page.text(), await readFile(new URL('../tour-engine/index.htm', import.meta.url), 'utf8'));
  const script = await fetch(base + '/tour/script.js?v=test');
  assert.equal(await script.text(), await readFile(new URL('../tour-engine/script.js', import.meta.url), 'utf8'));
  for (const asset of ['tour-bootstrap.js','tour-config.js','tour-base.css']) assert.equal((await fetch(base+'/tour/'+asset)).status,200);
  for (const [name, source] of Object.entries(featureStyles)) {
    const response = await fetch(base + '/tour/' + name + '?cache=unchanged');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/css/);
    assert.equal(await response.text(), await readFile(new URL('../' + source, import.meta.url), 'utf8'));
  }
  const svg = await fetch(base + '/tour/assets/image/stairs-down.svg');
  assert.equal(svg.status, 200);
  assert.equal(svg.headers.get('content-type'), 'image/svg+xml');
  for (const path of ['package.json', '.git/config', 'src/main.jsx', 'assets/%2e%2e%2f%2e%2e%2fpackage.json', 'assets/%2e%2e%2fpackage.json', 'assets/%2e%2e%5cpackage.json', 'missing.webp', 'sidebar.js', 'preloader.js', 'live-map.js', 'promo-video.js', 'brochure-gallery.js']) {
    assert.equal((await fetch(base + '/tour/' + path)).status, 404, path);
  }
  assert.equal((await fetch(base + '/tour/index.htm', { method: 'POST' })).status, 405);
});

test('development index.htm aliases the React entry without rewriting encoded query parameters', async t => {
  const redirect = shellEntryRedirect('/arcadia/');
  const server = createServer((req,res)=>redirect(req,res,()=>{res.writeHead(404);res.end();}));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
  const base='http://127.0.0.1:'+server.address().port;
  const result=await fetch(base+'/arcadia/index.htm?media-name=Living%20Room&skip-loading',{redirect:'manual'});
  assert.equal(result.status,302);
  assert.equal(result.headers.get('location'),'/arcadia/index.html?media-name=Living%20Room&skip-loading');
  assert.equal((await fetch(base+'/arcadia/other.htm')).status,404);
});

test('subfolder thumbnail URLs keep the original image bytes', async t => {
  const serve = publicThumbnailMiddleware(root, '/arcadia/');
  const server = createServer((req,res)=>serve(req,res,()=>{res.writeHead(404);res.end();}));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
  const base='http://127.0.0.1:'+server.address().port;
  for (const name of publicThumbnails) {
    const response=await fetch(base+'/arcadia/'+name+'?v=test');
    assert.equal(response.status,200);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile(new URL('../tour-engine/'+name,import.meta.url)));
  }
  assert.equal((await fetch(base+'/arcadia/script.js')).status,404);
});
