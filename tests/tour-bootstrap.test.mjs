import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
const code=await readFile(new URL('../tour-engine/tour-bootstrap.js',import.meta.url),'utf8');
function fixture(address,{shell=false,ready='complete'}={}) {
  const window=new EventTarget(); window.parent=shell ? {} : window;
  window.ATLAS_TOUR_CONFIG={promoVideoUrl:'https://www.youtube.com/embed/pU-4Lh4_-oM'};
  const document=new EventTarget(); document.readyState=ready;
  const nodes=new Map(['preloadContainer','promo-video-dialog','tour-bootstrap-value','tour-bootstrap-line','tour-startup-note'].map(id=>[id,{id,hidden:id==='tour-startup-note',remove(){assert.fail('bootstrap cannot remove the playback gate');}}]));
  document.getElementById=id=>nodes.get(id);
  const location=new URL(address); location.replace=value=>{location.redirected=value;};
  return {window,document,location,nodes,run:()=>runInNewContext(code,{window,document,location,URL,URLSearchParams,setInterval(){assert.fail('legacy polling');},setTimeout(){assert.fail('legacy animation');}})};
}

test('direct engine links enter React without dropping encoded scene names, skip-loading or the hash', () => {
  for(const entry of ['tour/index.htm','tour/']) {
    const f=fixture('https://example.test/arcadia/'+entry+'?media-name=Living%20Room&skip-loading&atlas-ui=react-controls#yaw=-14'); f.run();
    assert.equal(f.location.redirected,'https://example.test/arcadia/index.html?media-name=Living%20Room&skip-loading#yaw=-14');
    assert.equal(f.window.AtlasTourDocumentReady,undefined);
  }
});
test('the source index.htm entry routes to the shell beside it, without a redirect loop', () => {
  const f=fixture('http://127.0.0.1:5173/index.htm?media-index=29');f.run();
  assert.equal(f.location.redirected,'http://127.0.0.1:5173/index.html?media-index=29');
  const inside=fixture('http://127.0.0.1:5173/tour/index.htm?media-index=29&atlas-shell=react',{shell:true});inside.run();
  assert.equal(inside.location.redirected,undefined);assert.equal(inside.window.AtlasTourDocumentReady,true);
});
test('engine events are cached before DOM readiness, while startup gate remains in place until React commits', () => {
  const f=fixture('https://example.test/arcadia/tour/index.htm?atlas-shell=react',{shell:true,ready:'loading'});f.run();
  assert.equal(f.window.AtlasTourDocumentReady,undefined);
  f.window.dispatchEvent(new CustomEvent('atlas-tour:progress',{detail:70}));
  f.window.dispatchEvent(new Event('atlas-tour:ready'));
  assert.equal(f.window.AtlasTourLoadState.progress,100);assert.equal(f.window.AtlasTourLoadState.ready,true);
  f.document.readyState='interactive';f.document.dispatchEvent(new Event('readystatechange'));
  assert.equal(f.window.AtlasTourDocumentReady,true);
  assert.equal(f.window.AtlasTourBootstrap.promoGate,f.nodes.get('promo-video-dialog'));
  assert.equal(f.window.AtlasTourLoadingFinished,undefined);
  assert.equal(f.window.AtlasPromoSource,f.window.ATLAS_TOUR_CONFIG.promoVideoUrl);
});
test('opening local source files preserves the server-launch instruction', () => {
  const f=fixture('file:///arcadia/index.htm');f.run();
  assert.equal(f.nodes.get('tour-startup-note').hidden,false);
  assert.equal(f.nodes.get('tour-bootstrap-value').hidden,true);
  assert.equal(f.location.redirected,undefined);assert.equal(f.window.AtlasTourDocumentReady,undefined);
});
test('entry assets contain no duplicate UI renderers and retain only the startup curtain/gate', async () => {
  const html=await readFile(new URL('../tour-engine/index.htm',import.meta.url),'utf8');
  for(const file of ['sidebar.js','live-map.js','promo-video.js','brochure-gallery.js','preloader.js']) {
    await assert.rejects(access(new URL('../tour-engine/'+file,import.meta.url)));
    assert.ok(!html.includes(file));
  }
  assert.ok(html.includes('data-tour-bootstrap="curtain"'));assert.ok(html.includes('data-tour-bootstrap="promo-gate"'));
  assert.ok(!html.includes('<dialog'));assert.ok(!html.includes('id="live-map"'));
});
