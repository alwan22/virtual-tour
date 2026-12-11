import { bindTourDocument } from '../src/tour/document-session.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupScenes, navigateFromSidebar, subscribeTourSidebar } from '../src/features/sidebar/tour-sidebar.mjs';

function engineFixture() {
  const engine = new EventTarget();
  engine.document = { visibilityState: 'visible' };
  engine.AtlasTourManifest = { scenes: [{ index: 1, id: 'living', title: 'Living Room', group: 'interior-kos' }] };
  let index = null;
  let ready = false;
  let poll;
  engine.setInterval = callback => { poll = callback; return 7; };
  engine.clearInterval = timer => { assert.equal(timer, 7); poll = null; };
  engine.AtlasTourBridge = {
    getActiveSceneIndex: () => index,
    isReady: () => ready,
    navigateTo: () => ready,
  };
  return { engine, activate: value => { index = value; ready = true; }, poll: () => poll?.() };
}

test('sidebar waits for the actual active panorama and observes hotspot changes without duplicate updates', () => {
  const { engine, activate, poll } = engineFixture();
  const updates = [];
  const dispose = subscribeTourSidebar(engine, next => updates.push(next));
  assert.equal(updates[0].index, null);
  assert.equal(navigateFromSidebar(engine, 1), false);
  activate(1);
  engine.dispatchEvent(new Event('atlas-tour:ready'));
  assert.equal(updates.at(-1).index, 1);
  assert.equal(navigateFromSidebar(engine, 1), true);
  assert.equal(navigateFromSidebar(engine, '1'), false);
  poll();
  engine.dispatchEvent(new Event('hashchange'));
  assert.equal(updates.length, 2);
  activate(2);
  poll();
  assert.equal(updates.at(-1).index, 2);
  dispose();
  activate(3);
  engine.dispatchEvent(new Event('hashchange'));
  poll();
  assert.equal(updates.length, 3);
});

test('sidebar subscription survives StrictMode cleanup and skips background polling', () => {
  const { engine, activate, poll } = engineFixture();
  subscribeTourSidebar(engine, () => {})();
  const updates = [];
  const dispose = subscribeTourSidebar(engine, next => updates.push(next));
  engine.document.visibilityState = 'hidden';
  activate(1);
  poll();
  assert.equal(updates.length, 1);
  engine.document.visibilityState = 'visible';
  poll();
  assert.equal(updates.length, 2);
  dispose();
});

test('groups retain original order, filter empty groups and include unclassified panoramas', () => {
  const groups = groupScenes([{ index: 2, group: 'ground' }, { index: 1, group: 'aerial' }, { index: 3, group: 'custom' }]);
  assert.deepEqual(groups.map(group => group.id), ['aerial', 'ground', 'other']);
  assert.equal(groups.at(-1).scenes[0].index, 3);
});

test('portal binds once per ready engine document and stops observing on cleanup', () => {
  const frame = new EventTarget();
  frame.contentDocument = { body: {} };
  frame.contentWindow = { AtlasTourDocumentReady: true };
  const documents = [];
  const dispose = bindTourDocument(frame, document => documents.push(document));
  frame.dispatchEvent(new Event('load'));
  assert.equal(documents.length, 1);
  frame.contentDocument = { body: {} };
  frame.dispatchEvent(new Event('load'));
  assert.equal(documents.length, 2);
  dispose();
  frame.contentDocument = { body: {} };
  frame.dispatchEvent(new Event('load'));
  assert.equal(documents.length, 2);
});

test('portal reattaches after iframe reload before the new window load event', t => {
  t.mock.timers.enable({apis:['setInterval']});
  const frame=new EventTarget();const oldEngine=new EventTarget();
  oldEngine.AtlasTourDocumentReady=true;frame.contentWindow=oldEngine;frame.contentDocument={body:{}};
  let pending=0;
  const documents=[];const dispose=bindTourDocument(frame,doc=>documents.push(doc),{onPending:()=>pending++});
  assert.equal(pending,1);
  oldEngine.dispatchEvent(new Event('pagehide'));
  assert.equal(pending,2);
  const nextEngine=new EventTarget();frame.contentWindow=nextEngine;frame.contentDocument={body:{}};
  t.mock.timers.tick(100);assert.equal(documents.length,1);
  nextEngine.AtlasTourDocumentReady=true;t.mock.timers.tick(100);
  assert.equal(documents.length,2);
  frame.dispatchEvent(new Event('load'));assert.equal(documents.length,2);
  dispose();nextEngine.dispatchEvent(new Event('pagehide'));t.mock.timers.tick(100);
  assert.equal(documents.length,2);
});

test('pagehide disposes the old portal before polling and can reattach a restored document', t => {
  t.mock.timers.enable({apis:['setInterval']});
  const frame=new EventTarget();const engine=new EventTarget();engine.AtlasTourDocumentReady=true;
  const document={body:{}};frame.contentWindow=engine;frame.contentDocument=document;
  const order=[],documents=[];
  const dispose=bindTourDocument(frame,doc=>documents.push(doc),{
    onPending:()=>order.push('pending'),
    onPageHide:()=>{assert.equal(frame.contentDocument,document);order.push('dispose');},
  });
  order.length=0;engine.dispatchEvent(new Event('pagehide'));
  assert.deepEqual(order,['dispose','pending']);
  t.mock.timers.tick(100);assert.equal(documents.length,2);
  dispose();engine.dispatchEvent(new Event('pagehide'));
  assert.deepEqual(order,['dispose','pending']);
});
