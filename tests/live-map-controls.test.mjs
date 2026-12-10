import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { exterior, clubhouseEntrance, clubhouse, rumahKos, markerPosition, destinationPins, unwrapHeading, readLiveMap, subscribeLiveMap } from '../src/live-map-model.mjs';
import { readPanoramaControls, subscribePanoramaControls, toggleBridgeControl, toggleTourFullscreen } from '../src/panorama-controls.mjs';

function fixture() {
  const engine = new EventTarget();
  const document = engine.document = new EventTarget();
  document.hidden = false; document.fullscreenEnabled = true; document.fullscreenElement = null;
  const timers = new Map(); let sequence = 0;
  engine.setInterval = callback => { timers.set(++sequence, callback); return sequence; };
  engine.clearInterval = id => timers.delete(id);
  const scenes = Object.keys(exterior).map((id, index) => ({ id, index, title: 'Spot ' + index, group: 'ground' }));
  scenes.push({ id: clubhouseEntrance, index: 16, title: 'Clubhouse', group: 'interior' }, { id: 'bedroom', index: 29, title: 'Bedroom A 1st Floor', group: 'interior-kos' }, { id: 'aerial', index: 31, title: 'Aerial', group: 'aerial' });
  const state = { id: scenes[0].id, yaw: 10, muted: false, gyroscope: null };
  engine.AtlasTourBridge = {
    getScenes: () => scenes, getPanoramaView: () => ({ id: state.id, yaw: state.yaw }),
    getMuted: () => state.muted, setMuted: value => { state.muted = value; return true; },
    getGyroscopeEnabled: () => state.gyroscope, setGyroscopeEnabled: value => { state.gyroscope = value; return true; },
  };
  return { engine, state, scenes, timers, poll: () => [...timers.values()].forEach(callback => callback()) };
}

test('React retains all calibrated coordinates and pin offsets from the standalone map', async () => {
  const legacy = await readFile(new URL('../live-map.js', import.meta.url), 'utf8');
  const data = legacy.slice(legacy.indexOf('  var exterior ='), legacy.indexOf("  var map = document.getElementById"));
  const result = runInNewContext(data + ';JSON.stringify({exterior,clubhouse,rumahKos,pinOffsets})');
  const original = JSON.parse(result);
  assert.deepEqual(exterior, original.exterior);
  assert.deepEqual(clubhouse, original.clubhouse); assert.deepEqual(rumahKos, original.rumahKos);
  const { scenes } = fixture();
  const pins = destinationPins(scenes);
  assert.equal(pins.length, 17);
  for (const pin of pins) {
    const position = pin.scene.id === clubhouseEntrance ? original.clubhouse : original.exterior[pin.scene.id];
    const offset = original.pinOffsets[pin.scene.id] || [0,0];
    assert.equal(pin.x, position[0] + offset[0]); assert.equal(pin.y, position[1] + offset[1]);
    assert.equal(pin.left, (pin.x - 165) / 945 * 100);
    assert.equal(pin.top, (pin.y - 205) / 760 * 100);
  }
});

test('interior markers use their building, aerial hides the marker and heading takes the short path', () => {
  assert.deepEqual(markerPosition({group:'interior'}), clubhouse);
  assert.deepEqual(markerPosition({group:'interior-kos'}), rumahKos);
  assert.equal(markerPosition({group:'aerial',id:'aerial'}), undefined);
  assert.equal(unwrapHeading(-179, 0, 179), 181);
  assert.equal(unwrapHeading(179, 0, -179), -181);
  const { engine, state, scenes } = fixture();
  let snapshot = readLiveMap(engine, null, true);
  assert.equal(snapshot.heading, state.yaw + exterior[state.id][2]);
  state.id = 'bedroom'; snapshot = readLiveMap(engine, snapshot, true);
  assert.equal(snapshot.scene.title, 'Bedroom A 1st Floor');
  assert.equal(snapshot.hasHeading, false);
  state.id = 'aerial'; snapshot = readLiveMap(engine, snapshot, true);
  assert.equal(snapshot.position, undefined); assert.equal(snapshot.scene, scenes.at(-1));
});

test('collapsed map ignores yaw-only renders, follows hotspot scene changes and disposes every timer/listener', () => {
  const { engine, state, poll, timers } = fixture();
  const updates = [];
  const dispose = subscribeLiveMap(engine, value => updates.push(value));
  assert.equal(updates.length, 1);
  state.yaw += 30; poll(); assert.equal(updates.length, 1);
  state.id = 'bedroom'; poll(); assert.equal(updates.at(-1).scene.id, 'bedroom');
  engine.document.hidden = true; state.id = 'aerial'; poll(); assert.equal(updates.length, 2);
  engine.document.hidden = false; engine.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(updates.at(-1).scene.id, 'aerial');
  dispose(); assert.equal(timers.size, 0);
  state.id = 'bedroom'; engine.dispatchEvent(new Event('atlas-tour:ready')); assert.equal(updates.length, 3);
});

test('expanded map follows yaw and correctly resumes after collapsing', () => {
  const { engine, state, poll } = fixture(); const updates = [];
  let dispose = subscribeLiveMap(engine, value => updates.push(value), true);
  state.yaw += 15; poll(); assert.equal(updates.length, 2);
  assert.equal(updates[1].heading - updates[0].heading, 15);
  dispose();
  dispose = subscribeLiveMap(engine, value => updates.push(value), false, updates.at(-1));
  state.yaw += 10; poll(); assert.equal(updates.length, 2);
  dispose();
  dispose = subscribeLiveMap(engine, value => updates.push(value), true, updates.at(-1));
  assert.equal(updates[2].heading - updates[1].heading, 10); dispose();
});

test('controls reflect actual bridge/fullscreen state, avoid duplicate snapshots and survive StrictMode cleanup', () => {
  const { engine, state, timers, poll } = fixture();
  subscribePanoramaControls(engine, () => {})();
  const updates = [];
  const dispose = subscribePanoramaControls(engine, snapshot => updates.push(snapshot));
  assert.equal(readPanoramaControls(engine).gyroscope, null);
  assert.equal(toggleBridgeControl(engine, 'gyro'), false);
  assert.equal(toggleBridgeControl(engine, 'sound'), true); poll(); assert.equal(updates.at(-1).muted, true);
  state.gyroscope = false;
  assert.equal(toggleBridgeControl(engine, 'gyro'), true); poll(); assert.equal(updates.at(-1).gyroscope, true);
  const length = updates.length; poll(); assert.equal(updates.length, length);
  engine.document.fullscreenElement = {};
  engine.document.dispatchEvent(new Event('fullscreenchange')); assert.equal(updates.at(-1).fullscreen, true);
  dispose(); assert.equal(timers.size, 0);
  engine.document.fullscreenElement = null;
  engine.document.dispatchEvent(new Event('fullscreenchange')); assert.equal(updates.at(-1).fullscreen, true);
});

test('fullscreen actions invoke browser APIs in the user gesture and surface rejections', async () => {
  const { engine } = fixture(); const calls = [];
  engine.document.documentElement = { requestFullscreen: () => { calls.push('enter'); return Promise.resolve(); } };
  engine.document.exitFullscreen = () => { calls.push('exit'); return Promise.resolve(); };
  const pending = toggleTourFullscreen(engine); assert.deepEqual(calls, ['enter']); await pending;
  engine.document.fullscreenElement = {}; await toggleTourFullscreen(engine);
  assert.deepEqual(calls, ['enter','exit']);
  engine.document.exitFullscreen = () => Promise.reject(new Error('Denied'));
  await assert.rejects(toggleTourFullscreen(engine), /Denied/);
});

test('full React mode does not mount classic controls, map, dialogs or polling timers', async () => {
  let promoRemoved = false, mapRemoved = false;
  const nodes = new Map([
    ['promo-video-dialog',{querySelector:()=>({dataset:{src:'https://www.youtube.com/embed/pU-4Lh4_-oM'}}),remove:()=>{promoRemoved=true;}}],
    ['live-map',{remove:()=>{mapRemoved=true;}}],
  ]);
  const window = {parent:{},matchMedia:()=>({matches:false}),addEventListener(){assert.fail('legacy listener');}};
  const document = { readyState:'complete',getElementById:id=>nodes.get(id),createElement(){assert.fail('legacy UI mount');} };
  const context = { window, document, location:{search:'?atlas-ui=react-controls'}, URLSearchParams, setInterval(){assert.fail('legacy timer');} };
  runInNewContext(await readFile(new URL('../sidebar.js',import.meta.url),'utf8'),context);
  runInNewContext(await readFile(new URL('../live-map.js',import.meta.url),'utf8'),context);
  runInNewContext(await readFile(new URL('../promo-video.js',import.meta.url),'utf8'),context);
  assert.equal(promoRemoved,true); assert.equal(mapRemoved,true); assert.equal(window.AtlasReactUIReady,true);
});
