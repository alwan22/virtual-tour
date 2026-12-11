export function skipLoading(engine) {
  return engine.location.protocol !== 'file:' && [...new URLSearchParams(engine.location.search).keys()].some(key => key.toLowerCase() === 'skip-loading');
}
export function readLoading(engine) {
  const state = engine.AtlasTourLoadState;
  return { progress: state?.progress || 0, ready: Boolean(state?.ready) };
}
export function subscribeLoading(engine, onChange) {
  let previous;
  const sync = () => {
    const next = readLoading(engine);
    if (!previous || next.progress !== previous.progress || next.ready !== previous.ready) {
      previous = next; onChange(next);
    }
  };
  engine.addEventListener('atlas-tour:progress', sync);
  engine.addEventListener('atlas-tour:ready', sync);
  sync();
  return () => {
    engine.removeEventListener('atlas-tour:progress', sync);
    engine.removeEventListener('atlas-tour:ready', sync);
  };
}

// This controller reports completion; React hides the curtain before publishing
// the promo handoff. Cancelling an effect must never advance the entrance.
export function runCurtain(engine, element, onExited) {
  if (!readLoading(engine).ready) return () => {};
  let disposed = false, completed = false, frame, timer, animation;
  const finish = () => { if (!disposed && !completed) { completed = true; onExited(); } };
  if (skipLoading(engine)) finish();
  else frame = engine.requestAnimationFrame(() => {
    timer = engine.setTimeout(() => {
      if (disposed) return;
      if (engine.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof element.animate !== 'function') { finish(); return; }
      try {
        animation = element.animate([{ transform:'translateY(0)' }, { transform:'translateY(-100%)' }], {
          duration:760, easing:'cubic-bezier(.7, 0, .25, 1)', fill:'forwards',
        });
        animation.finished.then(finish, finish);
      } catch { finish(); }
    }, 180);
  });
  return () => {
    disposed = true;
    if (frame != null) engine.cancelAnimationFrame(frame);
    if (timer != null) engine.clearTimeout(timer);
    animation?.cancel();
  };
}
export function finishLoading(engine) {
  if (engine.AtlasTourLoadingFinished) return false;
  engine.AtlasTourLoadingFinished = true;
  engine.dispatchEvent(new engine.Event('atlas-tour:loading-finished'));
  return true;
}
