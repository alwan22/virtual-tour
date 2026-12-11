import { test } from 'node:test';
import assert from 'node:assert/strict';
import { subscribePromoRequests, safeContentUrl } from '../src/shared/modal-session.mjs';
import { mountPromoPlayer, loadYouTubeAPI } from '../src/features/promo-video/youtube-player.mjs';
import { clampZoom, fitPage, swipeDirection, bindBrochureGestures } from '../src/features/brochure/brochure-model.mjs';

test('promo opens after curtain handoff, including a delayed mount, and disposes subscriptions', () => {
  const engine = new EventTarget();
  let count = 0;
  const dispose = subscribePromoRequests(engine, () => count++);
  engine.dispatchEvent(new Event('atlas-tour:ready'));
  assert.equal(count, 0);
  engine.AtlasTourLoadingFinished = true;
  engine.dispatchEvent(new Event('atlas-tour:loading-finished'));
  assert.equal(count, 1);
  dispose();
  engine.dispatchEvent(new Event('atlas-tour:open-promo'));
  assert.equal(count, 1);
  const unbind = subscribePromoRequests(engine, () => count++);
  assert.equal(count, 2);
  unbind();
});

function playerFixture() {
  const players = [];
  const engine = {
    location: { origin: 'https://example.test' },
    document: { createElement: tag => ({ tag }), head: { appendChild() {} } },
    YT: { PlayerState: { ENDED: 0 }, Player: class {
      constructor(frame, options) { this.frame = frame; this.options = options; this.calls = []; players.push(this); }
      setVolume(value) { this.calls.push(['volume', value]); }
      unMute() { this.calls.push(['unmute']); }
      playVideo() { this.calls.push(['play']); }
      destroy() { this.calls.push(['destroy']); }
    } },
  };
  const slot = { children: [], replaceChildren(...children) { this.children = children; } };
  return { engine, slot, players };
}

test('YouTube starts unmuted at 50%, closes only at ENDED and ignores disposed callbacks', async () => {
  const { engine, slot, players } = playerFixture();
  let finished = 0;
  const dispose = mountPromoPlayer(engine, slot, 'https://www.youtube.com/embed/pU-4Lh4_-oM', () => finished++);
  await Promise.resolve();
  const player = players[0];
  player.options.events.onReady({ target: player });
  assert.deepEqual(player.calls, [['volume', 50], ['unmute'], ['play']]);
  const url = new URL(player.frame.src);
  assert.equal(url.searchParams.get('mute'), '0');
  assert.equal(url.searchParams.get('origin'), engine.location.origin);
  player.options.events.onStateChange({ target: player, data: 2 });
  assert.equal(finished, 0);
  player.options.events.onStateChange({ target: player, data: 0 });
  assert.equal(finished, 1);
  dispose(); dispose();
  player.options.events.onStateChange({ target: player, data: 0 });
  player.options.events.onReady({ target: player });
  assert.equal(finished, 1);
  assert.equal(player.calls.filter(call => call[0] === 'destroy').length, 1);
  assert.equal(slot.children.length, 0);
  const disposeNext = mountPromoPlayer(engine, slot, 'https://www.youtube.com/embed/pU-4Lh4_-oM', () => finished++);
  await Promise.resolve();
  assert.equal(players.length, 2);
  player.options.events.onStateChange({ target: player, data: 0 });
  assert.equal(finished, 1);
  disposeNext();
});

test('closing before the API finishes prevents late player creation, and API requests are shared', async () => {
  const { engine, slot } = playerFixture();
  const YT = engine.YT;
  delete engine.YT;
  let scripts = 0;
  engine.document.head.appendChild = () => scripts++;
  const dispose = mountPromoPlayer(engine, slot, 'https://www.youtube.com/embed/pU-4Lh4_-oM', () => assert.fail('stale ended'));
  const api = loadYouTubeAPI(engine);
  dispose();
  engine.YT = YT;
  engine.onYouTubeIframeAPIReady();
  await api;
  assert.equal(scripts, 1);
  assert.equal(slot.children.length, 0);
});

test('modal content resolves relative assets and rejects unsafe URL protocols', () => {
  assert.equal(safeContentUrl('assets/image/denah.jpeg', 'https://example.test/tour/index.htm'), 'https://example.test/tour/assets/image/denah.jpeg');
  assert.equal(safeContentUrl('javascript:alert(1)', 'https://example.test'), null);
  assert.equal(safeContentUrl('', 'https://example.test'), null);
});

test('brochure retains aspect ratio, clamps zoom and ignores vertical/zoomed swipes', () => {
  const fit = fitPage(400, 600, 1000, 2000, 1);
  assert.equal(fit.imageWidth / fit.imageHeight, .5);
  assert.ok(fit.imageWidth <= 376 && fit.imageHeight <= 576);
  assert.equal(clampZoom(.2), 1); assert.equal(clampZoom(9), 4);
  assert.equal(swipeDirection(-100, 10, 1), 1);
  assert.equal(swipeDirection(100, 10, 1), -1);
  assert.equal(swipeDirection(-100, 100, 1), 0);
  assert.equal(swipeDirection(-100, 0, 2), 0);
});

test('brochure touch listeners support swipe and pinch, then detach on close', () => {
  const stage = new EventTarget();
  stage.classList = { add() {}, remove() {} };
  const state = { index: 0, zoom: 1, loaded: true };
  const pages = [], zooms = [];
  const dispose = bindBrochureGestures(stage, { getState: () => state, showPage: next => pages.push(next), setZoom: zoom => zooms.push(zoom) });
  function touch(type, touches, changedTouches = []) {
    const event = new Event(type, { cancelable: true });
    Object.assign(event, { touches, changedTouches }); stage.dispatchEvent(event);
  }
  touch('touchstart', [{clientX: 200, clientY: 100}]);
  touch('touchend', [], [{clientX: 100, clientY: 105}]);
  assert.deepEqual(pages, [1]);
  touch('touchstart', [{clientX: 0, clientY: 0}, {clientX: 100, clientY: 0}]);
  touch('touchmove', [{clientX: 0, clientY: 0}, {clientX: 200, clientY: 0}]);
  assert.deepEqual(zooms, [2]);
  touch('touchend', []);
  dispose();
  touch('touchstart', [{clientX: 200, clientY: 100}]);
  touch('touchend', [], [{clientX: 100, clientY: 105}]);
  assert.deepEqual(pages, [1]);
});

function timerFixture(engine) {
  const pending = new Map(); let id = 0;
  engine.setTimeout = callback => { pending.set(++id, callback); return id; };
  engine.clearTimeout = key => pending.delete(key);
  return { pending, expire() { for (const [key, callback] of [...pending]) { if (pending.delete(key)) callback(); } } };
}
test('YouTube API timeout removes failed requests and permits a fresh retry', async () => {
  const { engine } = playerFixture();delete engine.YT;
  const timers = timerFixture(engine);const scripts=[];
  engine.document.head.appendChild = script => scripts.push(script);
  let removed=0;engine.document.createElement = () => ({ remove() { removed++; } });
  const previous=()=>{};engine.onYouTubeIframeAPIReady=previous;
  const request=loadYouTubeAPI(engine);
  const rejected=assert.rejects(request,/timed out/);
  timers.expire();await rejected;
  assert.equal(removed,1);assert.equal(engine.onYouTubeIframeAPIReady,previous);
  const next=loadYouTubeAPI(engine);assert.notEqual(next,request);
  const failed=assert.rejects(next,/unavailable/);scripts[1].onerror();await failed;
  assert.equal(timers.pending.size,0);
});
test('unready player times out once and ignores late ready or ended callbacks', async () => {
  const {engine,slot,players}=playerFixture();const timers=timerFixture(engine);
  let failures=0;
  const dispose=mountPromoPlayer(engine,slot,'https://www.youtube.com/embed/test',()=>assert.fail('failed video cannot release gate'),()=>failures++);
  await Promise.resolve();timers.expire();
  players[0].options.events.onReady({target:players[0]});
  players[0].options.events.onStateChange({target:players[0],data:0});
  players[0].options.events.onError();
  assert.equal(failures,1);assert.deepEqual(players[0].calls,[]);
  dispose();assert.equal(timers.pending.size,0);
});
test('ready player cancels timeout and closing removes all player timers', async () => {
  const {engine,slot,players}=playerFixture();const timers=timerFixture(engine);
  const dispose=mountPromoPlayer(engine,slot,'https://www.youtube.com/embed/test',()=>{},()=>assert.fail('ready player timed out'));
  await Promise.resolve();players[0].options.events.onReady({target:players[0]});
  assert.equal(timers.pending.size,0);dispose();timers.expire();
});
test('invalid promo URL reports a recoverable failure rather than crashing React', () => {
  const {engine,slot}=playerFixture();const timers=timerFixture(engine);let errors=0;
  const dispose=mountPromoPlayer(engine,slot,undefined,()=>{},()=>errors++);
  assert.equal(errors,1);dispose();assert.equal(timers.pending.size,0);
});

test('failed API detaches the autoplay iframe, and player teardown errors cannot block close', async () => {
  const {engine,slot,players}=playerFixture();const timers=timerFixture(engine);
  let failures=0;const dispose=mountPromoPlayer(engine,slot,'https://www.youtube.com/embed/test',()=>{},()=>failures++);
  await Promise.resolve();players[0].stopVideo=()=>{throw Error('vendor stop error');};
  players[0].destroy=()=>{throw Error('vendor destroy error');};
  timers.expire();assert.equal(failures,1);assert.equal(slot.children.length,0);
  assert.doesNotThrow(dispose);assert.equal(timers.pending.size,0);
});
