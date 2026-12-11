import { expect } from '@playwright/test';

// External services are deterministic fixtures. The production React bundle,
// bootstrap, 3DVista engine, scene data, media and bridge remain real.
export async function externalServices(page, { youtube = 'ready' } = {}) {
  await page.route('https://www.youtube.com/iframe_api', route => {
    if (youtube === 'fail') return route.abort();
    if (youtube === 'hang') return route.fulfill({ contentType: 'application/javascript', body: '' });
    return route.fulfill({ contentType: 'application/javascript', body: `
      window.__youtubeTest = { calls: [], ended() { this.options.events.onStateChange({target:this.player,data:0}); } };
      window.YT = {PlayerState:{ENDED:0}, Player:class {
        constructor(frame,options){ this.frame=frame; window.__youtubeTest.player=this; window.__youtubeTest.options=options; setTimeout(()=>options.events.onReady({target:this}),0); }
        setVolume(value){window.__youtubeTest.calls.push(['volume',value]);}
        unMute(){window.__youtubeTest.calls.push(['unmute']);}
        playVideo(){window.__youtubeTest.calls.push(['play']);}
        stopVideo(){window.__youtubeTest.calls.push(['stop']);}
        destroy(){window.__youtubeTest.calls.push(['destroy']);this.frame.remove();}
      }}; window.onYouTubeIframeAPIReady();
    ` });
  });
  await page.route('https://www.youtube.com/embed/**', route => route.fulfill({contentType:'text/html',body:'<html><body><button>Putar video uji</button></body></html>'}));
  await page.route('https://www.google.com/maps/embed**', route => route.fulfill({contentType:'text/html',body:'<html><body>Peta lokasi uji</body></html>'}));
}
export function ui(page) { return page.frameLocator('iframe.tour-frame'); }
export async function engineFrame(page) {
  await expect(ui(page).locator('#atlas-react-ui')).toBeAttached();
  return page.frames().find(frame => /\/tour\/index\.htm/.test(frame.url()));
}
export async function openTour(page, path = './?skip-loading') {
  await page.goto(path);
  const frame=await engineFrame(page);
  // Initial panorama decoding is a distinct phase from opening the modal.
  // Match the application's 45s loading-recovery window, without sleeping.
  await expect.poll(()=>frame.evaluate(()=>Boolean(window.AtlasTourLoadState?.ready)), {
    timeout:45000, message:'Panorama must become ready before the promo handoff',
  }).toBe(true);
  await expect(ui(page).getByRole('dialog', { name: 'Video promosi Atlas Arcadia', exact: true })).toBeVisible();
  return frame;
}
async function dismissMotionNotice(page) {
  const frame=page.frames().find(frame=>/\/tour\/index\.htm/.test(frame.url()));
  if (!frame || !await frame.evaluate(()=>window.AtlasTourPlaybackGate?.isBlocked() === false)) return;
  const notice=ui(page).getByText(/You are accessing this webpage through http/);
  if (await notice.isVisible()) await ui(page).getByRole('button',{name:'OK',exact:true}).click();
}
export async function closePromo(page) {
  await ui(page).getByRole('button', {name:'Tutup video dan lanjutkan tur',exact:true}).click();
  await expect(ui(page).getByRole('dialog', {name:'Video promosi Atlas Arcadia',exact:true})).not.toBeVisible();
  const frame=await engineFrame(page);
  await expect.poll(()=>frame.evaluate(()=>window.AtlasTourPlaybackGate.isBlocked())).toBe(false);
}
export async function openMenu(page, name) {
  await dismissMotionNotice(page);
  const toggle=ui(page).locator('#ql-sidebar-toggle');
  if (await toggle.isVisible()) await toggle.click();
  await ui(page).getByRole('button', {name,exact:true}).click();
}
