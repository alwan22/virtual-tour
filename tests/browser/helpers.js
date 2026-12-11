import { expect } from '@playwright/test';

// External services are deterministic fixtures. The production React bundle,
// bootstrap, 3DVista engine, scene data, media and bridge remain real.
export async function externalServices(page, { youtube = 'ready' } = {}) {
  // 3DVista displays this informational notice for mobile HTTP previews.
  // Acknowledge the visible notice; do not bypass permissions or secure contexts.
  await page.addLocatorHandler(ui(page).getByText(/You are accessing this webpage through http/), async () => {
    const frame=page.frames().find(frame=>/\/tour\/index\.htm/.test(frame.url()));
    // Only acknowledge after the actual tour gate is released. This avoids
    // a click aimed at the notice racing with the initial promo transition.
    if (!frame || !await frame.evaluate(()=>window.AtlasTourPlaybackGate?.isBlocked() === false)) return;
    const promo=ui(page).locator('#promo-video-dialog[open]');
    if (await promo.count()) return;
    try { await ui(page).getByRole('button', {name:'OK',exact:true}).click({timeout:1000}); }
    catch (error) {
      // The promo may enter the top layer between the check and click.
      // Leave the notice for the next action; the action itself must still pass.
      if (error.name !== 'TimeoutError') throw error;
    }
  }, { noWaitAfter: true });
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
  await expect(ui(page).getByRole('dialog', { name: 'Video promosi Atlas Arcadia', exact: true })).toBeVisible();
  return engineFrame(page);
}
export async function closePromo(page) {
  await ui(page).getByRole('button', {name:'Tutup video dan lanjutkan tur',exact:true}).click();
  await expect(ui(page).getByRole('dialog', {name:'Video promosi Atlas Arcadia',exact:true})).not.toBeVisible();
}
export async function openMenu(page, name) {
  const toggle=ui(page).locator('#ql-sidebar-toggle');
  if (await toggle.isVisible()) await toggle.click();
  await ui(page).getByRole('button', {name,exact:true}).click();
}
