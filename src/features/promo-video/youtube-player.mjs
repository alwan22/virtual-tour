const apiRequests = new WeakMap();
export function loadYouTubeAPI(engine) {
  if (engine.YT?.Player) return Promise.resolve(engine.YT);
  if (apiRequests.has(engine)) return apiRequests.get(engine);
  const request = new Promise((resolve, reject) => {
    const previous = engine.onYouTubeIframeAPIReady;
    const script = engine.document.createElement('script');
    const schedule = engine.setTimeout?.bind(engine) || setTimeout;
    const cancel = engine.clearTimeout?.bind(engine) || clearTimeout;
    let settled = false;
    const timer = schedule(() => finish(new Error('YouTube API timed out')), 20000);
    function finish(error) {
      if (settled) return;
      settled = true;
      cancel(timer);
      script.onerror = null;
      if (engine.onYouTubeIframeAPIReady === ready) engine.onYouTubeIframeAPIReady = previous;
      if (error) { apiRequests.delete(engine); script.remove?.(); reject(error); }
      else resolve(engine.YT);
    }
    function ready() {
      try { if (typeof previous === 'function') previous(); }
      finally { finish(engine.YT?.Player ? null : new Error('YouTube API unavailable')); }
    }
    engine.onYouTubeIframeAPIReady = ready;
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => finish(new Error('YouTube API unavailable'));
    engine.document.head.appendChild(script);
  });
  apiRequests.set(engine, request);
  return request;
}

// The DOM slot belongs to React; the external iframe belongs to the player.
export function mountPromoPlayer(engine, slot, source, onEnded, onError = () => {}) {
  let disposed = false, failed = false, player;
  const schedule = engine.setTimeout?.bind(engine) || setTimeout;
  const cancel = engine.clearTimeout?.bind(engine) || clearTimeout;
  const timer = schedule(fail, 20000);
  function fail() {
    if (disposed || failed) return;
    failed = true;
    cancel(timer);
    try { player?.stopVideo?.(); } catch { /* Detaching the iframe still stops its audio. */ }
    slot.replaceChildren();
    onError();
  }
  const video = engine.document.createElement('iframe');
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancel(timer);
    video.onerror = null;
    try { player?.destroy(); } catch { /* A failed external player must not prevent closing. */ }
    slot.replaceChildren();
  }
  let url;
  try { url = new URL(source); } catch { fail(); return dispose; }
  url.searchParams.set('enablejsapi', '1');
  url.searchParams.set('origin', engine.location.origin);
  url.searchParams.set('mute', '0');
  url.searchParams.set('autoplay', '1');
  url.searchParams.set('playsinline', '1');
  video.id = 'promo-video-player';
  video.title = 'Video promosi Atlas Arcadia di YouTube';
  video.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  video.referrerPolicy = 'strict-origin-when-cross-origin';
  video.allowFullscreen = true;
  video.onerror = fail;
  video.src = url.href;
  slot.replaceChildren(video);
  loadYouTubeAPI(engine).then(YT => {
    if (disposed || failed) return;
    player = new YT.Player(video, {
      events: {
        onReady(event) {
          if (disposed || failed || event.target !== player) return;
          cancel(timer);
          event.target.setVolume(50);
          event.target.unMute();
          event.target.playVideo();
        },
        onStateChange(event) {
          if (!disposed && !failed && event.target === player && event.data === YT.PlayerState.ENDED) onEnded();
        },
        onError: fail,
      },
    });
  }).catch(fail);
  return dispose;
}
