import { test, expect } from '@playwright/test';
import { externalServices, ui, openTour, closePromo, openMenu, engineFrame } from './helpers.js';

test('unavailable engine document can be retried without losing its deep link', async ({page}) => {
  await externalServices(page);await page.clock.install();
  let unavailable=true;
  await page.route('**/tour/index.htm?**',route=>unavailable ? route.fulfill({status:503,contentType:'text/html',body:'Tur sementara tidak tersedia'}) : route.continue());
  await page.goto('./?media-name=Living%20Room&skip-loading#yaw=-14');
  await expect(page.frameLocator('iframe.tour-frame').getByText('Tur sementara tidak tersedia')).toBeVisible();
  await page.clock.fastForward(31000);
  await expect(page.getByRole('button',{name:'Muat ulang tur'})).toBeVisible();
  unavailable=false;
  await page.getByRole('button',{name:'Muat ulang tur'}).click();
  await expect(ui(page).locator('#promo-video-dialog')).toBeVisible();
  await closePromo(page);
  await expect(ui(page).locator('#live-map-toggle')).toContainText('Living Room');
  await expect(page).toHaveURL(/media-name=Living%20Room&skip-loading#yaw=-14/);
});

test('skip-loading still offers recovery when the engine never becomes ready', async ({page}) => {
  const errors=[];page.on('pageerror', error=>errors.push(error.message));
  await externalServices(page);await page.clock.install();
  let blocked=true;
  await page.route('**/tour/script.js?**',route=>blocked ? route.abort() : route.continue());
  await page.goto('./?skip-loading');await engineFrame(page);
  await page.clock.fastForward(46000);
  await expect(ui(page).getByRole('button',{name:'Muat ulang',exact:true})).toBeVisible();
  await expect(ui(page).locator('#promo-video-dialog')).not.toBeVisible();
  blocked=false;await ui(page).getByRole('button',{name:'Muat ulang',exact:true}).click();
  await expect(ui(page).locator('#promo-video-dialog')).toBeVisible();
});

test('YouTube failure keeps the gate blocked until the user continues', async ({page}) => {
  await externalServices(page,{youtube:'fail'});
  const engine=await openTour(page);
  await expect(ui(page).getByRole('button',{name:'Coba lagi video'})).toBeVisible();
  expect(await engine.evaluate(()=>window.AtlasTourPlaybackGate.isBlocked())).toBe(true);
  await ui(page).getByRole('button',{name:'Lanjutkan tur',exact:true}).click();
  await expect(ui(page).locator('#promo-video-dialog')).not.toBeVisible();
  await expect.poll(()=>engine.evaluate(()=>window.AtlasTourPlaybackGate.isBlocked())).toBe(false);
});

test('stalled YouTube API times out and a fresh retry can play', async ({page}) => {
  await externalServices(page,{youtube:'hang'});await page.clock.install();
  const engine=await openTour(page);
  await page.clock.fastForward(21000);
  await expect(ui(page).getByRole('button',{name:'Coba lagi video'})).toBeVisible();
  expect(await engine.evaluate(()=>window.AtlasTourPlaybackGate.isBlocked())).toBe(true);
  await externalServices(page);
  await ui(page).getByRole('button',{name:'Coba lagi video'}).click();
  await expect.poll(()=>engine.evaluate(()=>window.__youtubeTest?.calls)).toContainEqual(['volume',50]);
  expect(await engine.evaluate(()=>window.AtlasTourPlaybackGate.isBlocked())).toBe(true);
  await closePromo(page);
});

test('brochure failed image retries the same page and restores zoom', async ({page}) => {
  await externalServices(page);
  let broken=true;
  await page.route('**/tour/assets/image/brosur-cover.jpeg',route=>broken ? route.abort() : route.continue());
  await openTour(page);await closePromo(page);await openMenu(page,'E-Brosur');
  await expect(ui(page).getByRole('button',{name:'Coba lagi halaman'})).toBeVisible();
  await expect(ui(page).getByRole('button',{name:'Perbesar brosur',exact:true})).toBeDisabled();
  broken=false;await ui(page).getByRole('button',{name:'Coba lagi halaman'}).click();
  await expect(ui(page).getByRole('button',{name:'Perbesar brosur',exact:true})).toBeEnabled();
  await expect(ui(page).getByRole('img',{name:'Sampul brosur, halaman 1'})).toBeVisible();
  await expect(ui(page).locator('.brochure-counter')).toHaveText('1 / 3');
});

test('slow map offers retry and preserves the direct Maps link', async ({page}) => {
  await externalServices(page);await page.clock.install();
  let release;
  let hold=true;
  const waiting=new Promise(resolve=>{release=resolve;});
  await page.route('https://www.google.com/maps/embed**',async route=>{
    if(hold) await waiting;
    await route.fulfill({contentType:'text/html',body:'Peta pulih'}).catch(()=>{});
  });
  await openTour(page);await closePromo(page);await openMenu(page,'Map Lokasi');
  await page.clock.fastForward(21000);
  await expect(ui(page).getByRole('button',{name:'Coba lagi peta'})).toBeVisible();
  await expect(ui(page).getByRole('link',{name:'Buka di Google Maps ↗'})).toHaveAttribute('href',/google.com\/maps/);
  hold=false;
  await ui(page).getByRole('button',{name:'Coba lagi peta'}).click();
  release();
  await expect(ui(page).frameLocator('.ql-location-map').getByText('Peta pulih')).toBeVisible();
  await expect(ui(page).getByRole('button',{name:'Coba lagi peta'})).not.toBeVisible();
});

test('React feature failure offers a shell retry and restores a fresh engine', async ({page}) => {
  await externalServices(page);const engine=await openTour(page);await closePromo(page);
  await engine.evaluate(()=>{window.ResizeObserver=class {constructor(){throw new Error('Simulated feature failure');}};});
  await openMenu(page,'E-Brosur');
  await expect(page.getByRole('button',{name:'Muat ulang tur'})).toBeVisible();
  await page.getByRole('button',{name:'Muat ulang tur'}).click();
  await expect(ui(page).locator('#promo-video-dialog')).toBeVisible();await closePromo(page);
  await openMenu(page,'E-Brosur');
  await expect(ui(page).getByRole('button',{name:'Perbesar brosur',exact:true})).toBeEnabled();
});
