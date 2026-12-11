import { test, expect } from '@playwright/test';
import { externalServices, ui, openTour, closePromo, openMenu, engineFrame } from './helpers.js';

test.beforeEach(async ({page}) => {
  await externalServices(page);
});

test('production entry preserves loading, promo gate, 50% volume and end-to-tour handoff', async ({page}) => {
  const errors=[]; page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(() => {
    window.__loadingEvents=[];
    window.addEventListener('atlas-tour:loading-finished',()=>window.__loadingEvents.push({hidden:document.getElementById('preloadContainer')?.hidden,ready:window.AtlasTourLoadState?.ready}));
  });
  const engine=await openTour(page,'tour/index.htm');
  await expect(page).toHaveURL(/\/arcadia\/index.html$/);
  await expect(ui(page).locator('#preloadContainer')).toBeHidden();
  expect(await engine.evaluate(()=>window.__loadingEvents)).toEqual([{hidden:true,ready:true}]);
  await expect.poll(()=>engine.evaluate(()=>window.__youtubeTest?.calls)).toContainEqual(['volume',50]);
  expect(await engine.evaluate(()=>window.__youtubeTest.calls)).toContainEqual(['unmute']);
  expect(await engine.evaluate(()=>window.AtlasTourPlaybackGate.isBlocked())).toBe(true);
  await ui(page).frameLocator('#promo-video-player').getByRole('button',{name:'Putar video uji'}).click();
  expect(await engine.evaluate(()=>window.AtlasTourPlaybackGate.isBlocked())).toBe(true);
  const close=ui(page).getByRole('button',{name:'Tutup video dan lanjutkan tur'});
  const bounds=await close.boundingBox(); const viewport=page.viewportSize();
  expect(bounds.width).toBeGreaterThanOrEqual(44);expect(bounds.height).toBeGreaterThanOrEqual(44);
  expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(viewport.width);
  expect(bounds.y+bounds.height).toBeLessThanOrEqual(viewport.height);
  await engine.evaluate(()=>window.__youtubeTest.ended());
  await expect(ui(page).locator('#promo-video-dialog')).not.toBeVisible();
  await expect.poll(()=>engine.evaluate(()=>window.AtlasTourPlaybackGate.isBlocked())).toBe(false);
  expect(await engine.evaluate(()=>window.__youtubeTest.calls.filter(call=>call[0]==='destroy').length)).toBe(1);
  await expect(ui(page).locator('#live-map-toggle')).toHaveAttribute('aria-expanded','false');
  await expect(ui(page).locator('#live-map-toggle')).toContainText('Entrance');
  expect(errors).toEqual([]);
});

test('encoded deep link, sidebar navigation, live map and sound keep the same engine document', async ({page}) => {
  const engine=await openTour(page,'index.htm?media-name=Living%20Room&skip-loading#yaw=-14');
  await closePromo(page);
  await expect(page).toHaveURL(/media-name=Living%20Room&skip-loading/);
  await expect(ui(page).locator('#live-map-toggle')).toContainText('Living Room');
  await engine.evaluate(()=>window.__documentIdentity='preserved');
  await openMenu(page,'Bedroom A 1st Floor');
  await expect(ui(page).locator('#live-map-toggle')).toContainText('Bedroom A 1st Floor');
  expect(await engine.evaluate(()=>window.__documentIdentity)).toBe('preserved');
  await ui(page).locator('#live-map-toggle').click();
  await expect(ui(page).getByRole('group',{name:'Pin tujuan pada denah'})).toBeVisible();
  const pin=ui(page).getByRole('button',{name:'Pindah ke Entrance',exact:true});
  await pin.click();
  await expect(ui(page).locator('#live-map-toggle')).toContainText('Entrance');
  const sound=ui(page).locator('#ql-btn-sound');
  const previous=await sound.getAttribute('aria-pressed');await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed',previous==='true'?'false':'true');
  expect(await engine.evaluate(()=>window.__documentIdentity)).toBe('preserved');
});

test('brochure navigation, zoom, thumbnails, escape and map remain usable', async ({page,isMobile}) => {
  await openTour(page);await closePromo(page);
  await openMenu(page,'E-Brosur');
  await expect(ui(page).locator('#brochure-thumbnails')).toBeHidden();
  await expect(ui(page).getByRole('button',{name:'Perbesar brosur',exact:true})).toBeEnabled();
  if (isMobile) {
    const stage=await ui(page).locator('.brochure-stage').boundingBox();
    const touch=await page.context().newCDPSession(page);
    const x=stage.x+stage.width*.75,y=stage.y+stage.height*.5;
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-stage.width*.5,y}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await touch.detach();
  } else await ui(page).getByRole('button',{name:'Halaman berikutnya'}).click();
  await expect(ui(page).locator('.brochure-counter')).toHaveText('2 / 3');
  await expect(ui(page).getByRole('button',{name:'Perbesar brosur',exact:true})).toBeEnabled();
  await ui(page).getByRole('button',{name:'Perbesar brosur',exact:true}).click();
  await expect(ui(page).getByRole('button',{name:'Sesuaikan halaman ke layar'})).toHaveText('150%');
  await ui(page).getByRole('button',{name:'Halaman',exact:true}).click();
  await ui(page).getByRole('button',{name:'Halaman 3: Denah kawasan',exact:true}).click();
  await expect(ui(page).locator('.brochure-counter')).toHaveText('3 / 3');
  await ui(page).getByRole('button',{name:'Tutup e-brosur'}).press('Escape');
  await expect(ui(page).locator('#ql-explore-dialog')).not.toBeVisible();
  await expect(ui(page).locator('.brochure-gallery')).not.toBeAttached();
  await openMenu(page,'Map Lokasi');
  await expect(ui(page).getByRole('link',{name:'Buka di Google Maps ↗'})).toHaveAttribute('href',/google.com\/maps/);
  await expect(ui(page).frameLocator('.ql-location-map').getByText('Peta lokasi uji')).toBeVisible();
  await ui(page).getByRole('button',{name:'Tutup peta lokasi'}).click();
  await expect(ui(page).locator('#ql-explore-dialog')).not.toBeVisible();
});
