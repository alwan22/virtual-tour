const apiRequests = new WeakMap();
export function loadYouTubeAPI(engine) {
  if (engine.YT?.Player) return Promise.resolve(engine.YT);
  if (apiRequests.has(engine)) return apiRequests.get(engine);
  const request = new Promise((resolve, reject) => {
    const previous = engine.onYouTubeIframeAPIReady;
    engine.onYouTubeIframeAPIReady = () => {
      try { if (typeof previous === 'function') previous(); }
      finally { resolve(engine.YT); }
    };
    const script = engine.document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => { apiRequests.delete(engine); script.remove(); reject(new Error('YouTube API unavailable')); };
    engine.document.head.appendChild(script);
  });
  apiRequests.set(engine, request);
  return request;
}

// Own the external player in a DOM slot so YT may replace/destroy its iframe
// without removing a node that React itself owns.
export function mountPromoPlayer(engine, slot, source, onEnded, onError = () => {}) {
  let disposed = false;
  let player;
  const video = engine.document.createElement('iframe');
  const url = new URL(source);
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
  video.src = url.href;
  slot.replaceChildren(video);
  loadYouTubeAPI(engine).then(YT => {
    if (disposed) return;
    player = new YT.Player(video, {
      events: {
        onReady(event) {
          if (disposed || event.target !== player) return;
          event.target.setVolume(50);
          event.target.unMute();
          event.target.playVideo();
        },
        onStateChange(event) {
          if (!disposed && event.target === player && event.data === YT.PlayerState.ENDED) onEnded();
        },
        onError() { if (!disposed) onError(); },
      },
    });
  }).catch(() => { if (!disposed) onError(); });
  return () => {
    if (disposed) return;
    disposed = true;
    player?.destroy();
    slot.replaceChildren();
  };
}
