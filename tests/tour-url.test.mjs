import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTourUrl } from '../src/tour/tour-url.mjs';

test('forwards initial query and hash without re-encoding scene names', () => {
  assert.equal(createTourUrl('https://example.test/index.html?media-name=Living%20Room#yaw=-52&pitch=-2','/'),
    'https://example.test/tour/index.htm?media-name=Living%20Room&atlas-shell=react#yaw=-52&pitch=-2');
});
test('supports hosting in a subdirectory and skip-loading deep links', () => {
  assert.equal(createTourUrl('https://example.test/arcadia-tour/index.htm?skip-loading&media-index=29#yaw=-14'),
    'https://example.test/arcadia-tour/tour/index.htm?skip-loading&media-index=29&atlas-shell=react#yaw=-14');
});
test('supports directory entry URLs and a configured Vite asset base', () => {
  assert.equal(createTourUrl('https://example.test/arcadia-tour/'),'https://example.test/arcadia-tour/tour/index.htm?atlas-shell=react');
  assert.equal(createTourUrl('http://127.0.0.1:5173/?media-index=32','/'),'http://127.0.0.1:5173/tour/index.htm?media-index=32&atlas-shell=react');
});
test('old migration flags and repeated shell markers are normalized without altering content parameters', () => {
  const url=createTourUrl('https://example.test/arcadia/?atlas-ui=react-preloader&media-name=Living%20Room&atlas-shell=old&ATLAS-SHELL=duplicate#media=29');
  assert.equal(url,'https://example.test/arcadia/tour/index.htm?media-name=Living%20Room&atlas-shell=react#media=29');
});
