import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindTourFrame } from '../src/tour/frame-session.mjs';

function mockWindow(address) {
  const win = new EventTarget();
  let url = new URL(address);
  Object.defineProperty(win, 'location', { get: () => url });
  win.history = {
    state: { preserved: true },
    calls: 0,
    replaceState(state, _, next) {
      this.state = state;
      this.calls++;
      url = new URL(next, url);
    },
  };
  return win;
}
function fixture() {
  const host = mockWindow('https://example.test/arcadia/index.htm?language=en#media=28');
  const frame = new EventTarget();
  frame.contentWindow = mockWindow('https://example.test/arcadia/tour/index.htm?language=en#media=28');
  frame.contentDocument = { readyState: 'complete' };
  return { host, frame, child: frame.contentWindow };
}

test('updates the outer deep link without loading the engine again', () => {
  const { host, frame, child } = fixture();
  const dispose = bindTourFrame(frame, host);
  child.location.hash = 'media=29&yaw=-14';
  child.dispatchEvent(new Event('hashchange'));
  assert.equal(host.location.href, 'https://example.test/arcadia/index.htm?language=en#media=29&yaw=-14');
  assert.deepEqual(host.history.state, { preserved: true });
  child.dispatchEvent(new Event('hashchange'));
  assert.equal(host.history.calls, 1);
  assert.equal(frame.contentWindow, child);
  dispose();
});
test('forwards browser hash navigation and removes every listener on cleanup', () => {
  const { host, frame, child } = fixture();
  const dispose = bindTourFrame(frame, host);
  host.location.hash = 'media=33';
  host.dispatchEvent(new Event('hashchange'));
  assert.equal(child.location.hash, '#media=33');
  dispose();
  host.location.hash = 'media=32';
  host.dispatchEvent(new Event('popstate'));
  assert.equal(child.location.hash, '#media=33');
  child.location.hash = 'media=31';
  child.dispatchEvent(new Event('hashchange'));
  assert.equal(host.location.hash, '#media=32');
});
test('React effect setup-cleanup-setup does not duplicate subscriptions', () => {
  const { host, frame, child } = fixture();
  bindTourFrame(frame, host)();
  const dispose = bindTourFrame(frame, host);
  frame.dispatchEvent(new Event('load'));
  child.location.hash = 'media=30';
  child.dispatchEvent(new Event('hashchange'));
  assert.equal(host.history.calls, 1);
  dispose();
});
test('does not bind a different-origin or blank iframe', () => {
  const { host, frame } = fixture();
  frame.contentWindow = mockWindow('https://other.test/tour/index.htm');
  const dispose = bindTourFrame(frame, host);
  host.dispatchEvent(new Event('hashchange'));
  assert.equal(frame.contentWindow.location.hash, '');
  dispose();
});
