import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { finishLoading, readLoading, runCurtain, skipLoading, subscribeLoading } from '../src/preloader-model.mjs';
import { subscribePromoRequests } from '../src/modal-session.mjs';

function fixture(search = '') {
  const engine = new EventTarget();
  engine.location = { search, protocol:'https:' }; engine.Event = Event;
  engine.parent = {}; engine.matchMedia = () => ({ matches:false });
  let clock = 0, sequence = 0;
  const timers = new Map(), frames = new Map();
  engine.setTimeout = (callback, delay) => { const id=++sequence; timers.set(id,{callback,time:clock+delay}); return id; };
  engine.clearTimeout = id => timers.delete(id);
  engine.requestAnimationFrame = callback => { frames.set(++sequence,callback); return sequence; };
  engine.cancelAnimationFrame = id => frames.delete(id);
  engine.AtlasTourLoadState = { progress:100, ready:true };
  const animations = [];
  const element = { hidden:false, animate(keyframes,options) {
    let resolve, reject;
    const finished = new Promise((yes,no) => { resolve=yes; reject=no; });
    const animation = { finished, resolve, reject, keyframes, options, cancel:()=>reject(new Error('cancelled')) };
    animations.push(animation); return animation;
  } };
  function frame() { const callbacks=[...frames.values()]; frames.clear(); callbacks.forEach(callback=>callback()); }
  function advance(ms) {
    const end=clock+ms;
    while (true) {
      const next=[...timers].filter(([,item])=>item.time<=end).sort((a,b)=>a[1].time-b[1].time)[0];
      if (!next) break;
      timers.delete(next[0]); clock=next[1].time; next[1].callback();
    }
    clock=end;
  }
  return { engine, element, animations, frame, advance, timers, frames };
}

test('bootstrap records monotonic real progress/ready before React mounts without hiding or advancing the tour', async () => {
  const { engine }=fixture('?atlas-ui=react-preloader');
  const nodes = new Map(['preloadContainer','promo-video-dialog','live-map'].map(id=>[id,{id,remove(){assert.fail('premature removal');}}]));
  nodes.set('promo-video-player',{dataset:{src:'https://www.youtube.com/embed/pU-4Lh4_-oM'}});
  engine.document={getElementById:id=>nodes.get(id)};
  let handoffs=0; engine.addEventListener('atlas-tour:loading-finished',()=>handoffs++);
  runInNewContext(await readFile(new URL('../preloader.js',import.meta.url),'utf8'),{
    window:engine, document:engine.document, location:engine.location, URLSearchParams,
    setTimeout(){assert.fail('classic preloader timer');},
  });
  assert.equal(engine.AtlasReactUIReady,true);
  assert.equal(engine.AtlasLegacyLoadingUI.promo,nodes.get('promo-video-dialog'));
  const updates=[]; const dispose=subscribeLoading(engine,state=>updates.push(state));
  const progress=value=>engine.dispatchEvent(new CustomEvent('atlas-tour:progress',{detail:value}));
  progress(36.9); progress(12); progress(NaN); progress(150);
  assert.deepEqual(updates.map(state=>state.progress),[0,36,99]);
  assert.equal(readLoading(engine).ready,false); assert.equal(handoffs,0);
  engine.dispatchEvent(new Event('atlas-tour:ready')); progress(3);
  assert.deepEqual(readLoading(engine),{progress:100,ready:true}); assert.equal(handoffs,0);
  dispose(); progress(4); assert.equal(updates.length,4);
  const late=[]; subscribeLoading(engine,state=>late.push(state))();
  assert.deepEqual(late,[{progress:100,ready:true}]);
});

test('100% is painted before the 180ms hold and 760ms curtain, with promo handoff only after exit', async () => {
  const { engine,element,animations,frame,advance }=fixture();
  let exits=0, promos=0, gate=true;
  engine.AtlasTourBridge={setPromoPlaybackBlocked:()=>assert.fail('preloader must not release gate')};
  const disposePromo=subscribePromoRequests(engine,()=>promos++);
  const dispose=runCurtain(engine,element,()=>{exits++;});
  assert.equal(exits,0); frame(); advance(179); assert.equal(animations.length,0);
  advance(1); assert.equal(animations.length,1); assert.equal(exits,0);
  assert.equal(animations[0].options.duration,760);
  assert.deepEqual(animations[0].keyframes,[{transform:'translateY(0)'},{transform:'translateY(-100%)'}]);
  animations[0].resolve(); await Promise.resolve(); assert.equal(exits,1); assert.equal(promos,0);
  // Equivalent to React's hidden DOM commit followed by its layout effect.
  element.hidden=true; finishLoading(engine); assert.equal(promos,1); assert.equal(gate,true);
  assert.equal(finishLoading(engine),false); assert.equal(promos,1);
  dispose(); disposePromo();
});

test('StrictMode cleanup and cancelled animation never advance or duplicate the entrance', async () => {
  const { engine,element,animations,frame,advance,timers,frames }=fixture(); let exits=0;
  runCurtain(engine,element,()=>exits++)(); frame(); advance(1000); assert.equal(animations.length,0);
  const dispose=runCurtain(engine,element,()=>exits++); frame(); advance(180);
  dispose(); await Promise.resolve(); assert.equal(exits,0); assert.equal(timers.size,0); assert.equal(frames.size,0);
  const next=runCurtain(engine,element,()=>exits++); frame(); advance(180);
  animations.at(-1).resolve(); await Promise.resolve(); assert.equal(exits,1); next();
});

test('skip-loading waits for engine ready but bypasses the hold/animation; query handling stays case insensitive', () => {
  const { engine,element,frame,advance }=fixture('?SKIP-LOADING&media-index=29'); let exits=0;
  assert.equal(skipLoading(engine),true); engine.AtlasTourLoadState.ready=false;
  runCurtain(engine,element,()=>exits++)(); frame(); advance(1000); assert.equal(exits,0);
  engine.AtlasTourLoadState.ready=true; runCurtain(engine,element,()=>exits++)(); assert.equal(exits,1);
  engine.location.protocol='file:'; assert.equal(skipLoading(engine),false);
});

test('reduced motion and missing animation API retain the hold but skip the curtain motion', () => {
  for (const reduced of [true,false]) {
    const { engine,element,frame,advance,animations }=fixture(); let exits=0;
    if (reduced) engine.matchMedia=()=>({matches:true}); else delete element.animate;
    const dispose=runCurtain(engine,element,()=>exits++); frame(); advance(179); assert.equal(exits,0);
    advance(1); assert.equal(exits,1); assert.equal(animations.length,0); dispose();
  }
});

test('failed browser animation can complete safely but disposed callbacks cannot publish', async () => {
  const { engine,element,frame,advance,animations }=fixture(); let exits=0;
  const dispose=runCurtain(engine,element,()=>exits++); frame(); advance(180);
  animations[0].reject(new Error('browser animation failure')); await Promise.resolve(); assert.equal(exits,1); dispose();
  const second=runCurtain(engine,element,()=>exits++); frame(); advance(180); second();
  await Promise.resolve(); assert.equal(exits,1); assert.equal(engine.AtlasTourLoadingFinished,undefined);
});

test('phase five classic scripts do not mount or bind a second UI', async () => {
  const window={parent:{},matchMedia:()=>({matches:false})};
  const document={readyState:'complete',getElementById(){assert.fail('legacy UI lookup');}};
  const context={window,document,location:{search:'?atlas-ui=react-preloader'},URLSearchParams};
  for (const file of ['sidebar.js','live-map.js','promo-video.js']) runInNewContext(await readFile(new URL('../'+file,import.meta.url),'utf8'),context);
});
