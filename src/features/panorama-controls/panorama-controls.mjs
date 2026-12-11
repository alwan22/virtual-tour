export function readPanoramaControls(engine) {
  const bridge = engine.AtlasTourBridge;
  return {
    muted: bridge?.getMuted() ?? null,
    gyroscope: bridge?.getGyroscopeEnabled() ?? null,
    fullscreen: Boolean(engine.document.fullscreenElement),
    fullscreenEnabled: Boolean(engine.document.fullscreenEnabled),
  };
}
export function subscribePanoramaControls(engine, onChange) {
  let previous;
  function sync() {
    const next = readPanoramaControls(engine);
    if (previous && Object.keys(next).every(key => next[key] === previous[key])) return;
    previous = next;
    onChange(next);
  }
  const visible = () => { if (!engine.document.hidden) sync(); };
  engine.addEventListener('atlas-tour:ready', sync);
  engine.document.addEventListener('fullscreenchange', sync);
  engine.document.addEventListener('visibilitychange', visible);
  const timer = engine.setInterval(visible, 850);
  sync();
  return () => {
    engine.removeEventListener('atlas-tour:ready', sync);
    engine.document.removeEventListener('fullscreenchange', sync);
    engine.document.removeEventListener('visibilitychange', visible);
    engine.clearInterval(timer);
  };
}
export function toggleBridgeControl(engine, kind) {
  const bridge = engine.AtlasTourBridge;
  const getter = kind === 'sound' ? 'getMuted' : 'getGyroscopeEnabled';
  const setter = kind === 'sound' ? 'setMuted' : 'setGyroscopeEnabled';
  const state = bridge?.[getter]?.();
  return state != null && bridge?.[setter]?.(!state) === true;
}
export function toggleTourFullscreen(engine) {
  const document = engine.document;
  return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
}
