import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTourUrl } from '../src/tour-url.mjs';

test('forwards initial query and hash without re-encoding scene names', () => {
  assert.equal(
    createTourUrl('https://example.test/index.html?media-name=Living%20Room#yaw=-52&pitch=-2', '/'),
    'https://example.test/tour/index.htm?media-name=Living%20Room#yaw=-52&pitch=-2',
  );
});
test('supports hosting in a subdirectory', () => {
  assert.equal(createTourUrl('https://example.test/arcadia-tour/index.htm?skip-loading#media=29'),
    'https://example.test/arcadia-tour/tour/index.htm?skip-loading#media=29');
});
test('supports a directory entry URL and a configured asset base', () => {
  assert.equal(createTourUrl('https://example.test/arcadia-tour/'),
    'https://example.test/arcadia-tour/tour/index.htm');
  assert.equal(createTourUrl('http://127.0.0.1:5173/?media-index=32', '/'),
    'http://127.0.0.1:5173/tour/index.htm?media-index=32');
});

test('React sidebar mode is explicit while direct tour URLs retain the legacy sidebar', () => {
  const address = createTourUrl('https://example.test/arcadia/?media-index=29#yaw=-14', './', { reactSidebar: true });
  const url = new URL(address);
  assert.equal(url.searchParams.get('atlas-ui'), 'react-sidebar');
  assert.equal(url.searchParams.get('media-index'), '29');
  assert.equal(url.hash, '#yaw=-14');
  assert.equal(new URL(createTourUrl('https://example.test/arcadia/')).searchParams.has('atlas-ui'), false);
});

test('React modal mode is explicit and keeps panorama deep links', () => {
  const url = new URL(createTourUrl('https://example.test/arcadia/?media-index=29#yaw=-14', './', { reactModals: true }));
  assert.equal(url.searchParams.get('atlas-ui'), 'react-modals');
  assert.equal(url.searchParams.get('media-index'), '29');
  assert.equal(url.hash, '#yaw=-14');
});

test('React controls mode supersedes earlier modes while preserving deep links', () => {
  const url = new URL(createTourUrl('https://example.test/arcadia/?media-index=29#yaw=-14', './', { reactControls:true, reactModals:true }));
  assert.equal(url.searchParams.get('atlas-ui'),'react-controls');
  assert.equal(url.searchParams.get('media-index'),'29'); assert.equal(url.hash,'#yaw=-14');
});

test('React preloader mode preserves initial scene and skip-loading deep links', () => {
  const url=new URL(createTourUrl('https://example.test/arcadia/?media-index=29&skip-loading#yaw=-14','./',{reactPreloader:true,reactControls:true}));
  assert.equal(url.searchParams.get('atlas-ui'),'react-preloader'); assert.equal(url.searchParams.get('media-index'),'29');
  assert.equal(url.searchParams.has('skip-loading'),true); assert.equal(url.hash,'#yaw=-14');
});
