(function () {
  'use strict';

  function contentQuery(search) {
    return search.replace(/^\?/, '').split('&').filter(function (part) {
      if (!part) return false;
      try { return !['atlas-ui', 'atlas-shell'].includes(decodeURIComponent(part.split('=')[0]).toLowerCase()); }
      catch (_) { return true; }
    }).join('&');
  }

  var shell = window.parent !== window && new URLSearchParams(location.search).get('atlas-shell') === 'react';
  if (!shell && location.protocol !== 'file:') {
    // Direct links keep their panorama/query/hash and enter through React.
    var engineDirectory = /\/tour\/(?:index\.html?)?$/i.test(location.pathname);
    var target = new URL(engineDirectory ? '../index.html' : './index.html', location.href);
    target.search = contentQuery(location.search);
    target.hash = location.hash;
    location.replace(target.href);
    return;
  }

  function prepare() {
    if (document.readyState === 'loading') return;
    document.removeEventListener('readystatechange', prepare);
    if (location.protocol === 'file:') {
      document.getElementById('tour-bootstrap-value').hidden = true;
      document.getElementById('tour-bootstrap-line').hidden = true;
      document.getElementById('tour-startup-note').hidden = false;
      return;
    }
    window.AtlasTourBootstrap = {
      curtain: document.getElementById('preloadContainer'),
      promoGate: document.getElementById('promo-video-dialog')
    };
    window.AtlasTourDocumentReady = true;
  }

  if (shell) {
    var state = window.AtlasTourLoadState = { progress: 0, ready: false };
    window.AtlasPromoSource = window.ATLAS_TOUR_CONFIG.promoVideoUrl;
    function progress(event) {
      if (!state.ready && Number.isFinite(event.detail)) state.progress = Math.max(state.progress, Math.min(99, Math.floor(event.detail)));
    }
    window.addEventListener('atlas-tour:progress', progress);
    window.addEventListener('atlas-tour:ready', function () {
      state.progress = 100;
      state.ready = true;
      window.removeEventListener('atlas-tour:progress', progress);
    }, { once: true });
    window.addEventListener('contextmenu', function (event) {
      event.preventDefault(); event.stopImmediatePropagation();
    }, { capture: true });
  }
  // interactive occurs before deferred engine scripts complete, keeping React's
  // loading recovery available even when a later engine request is slow.
  document.addEventListener('readystatechange', prepare);
  prepare();
})();
