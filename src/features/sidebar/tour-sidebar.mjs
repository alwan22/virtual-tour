export const zones = [
  { id: 'aerial', label: 'Aerial' },
  { id: 'ground', label: 'Ground View' },
  { id: 'interior', label: 'Interior Arcadia Clubhouse' },
  { id: 'interior-kos', label: 'Interior Rumah Kos' },
];

export function groupScenes(scenes) {
  const groups = zones.map(zone => ({ ...zone, scenes: scenes.filter(scene => scene.group === zone.id) }));
  const extras = scenes.filter(scene => !zones.some(zone => zone.id === scene.group));
  if (extras.length) groups.push({ id: 'other', label: 'Lainnya', scenes: extras });
  return groups.filter(group => group.scenes.length);
}

const emptyScenes = [];
export function readTourSidebar(engine) {
  const scenes = engine.AtlasTourManifest?.scenes || emptyScenes;
  const index = engine.AtlasTourBridge?.getActiveSceneIndex() ?? null;
  return { scenes, index, ready: Boolean(engine.AtlasTourBridge?.isReady()) };
}

// Hotspot navigation can bypass our custom events; retain a lightweight fallback.
export function subscribeTourSidebar(engine, onChange) {
  let previous;
  function sync() {
    const next = readTourSidebar(engine);
    if (!previous || next.scenes !== previous.scenes || next.index !== previous.index || next.ready !== previous.ready) {
      previous = next;
      onChange(next);
    }
  }
  const events = ['atlas-tour:manifest-ready', 'atlas-tour:ready', 'hashchange'];
  events.forEach(event => engine.addEventListener(event, sync));
  const timer = engine.setInterval(() => {
    if (engine.document.visibilityState !== 'hidden') sync();
  }, 850);
  sync();
  return () => {
    events.forEach(event => engine.removeEventListener(event, sync));
    engine.clearInterval(timer);
  };
}

export function navigateFromSidebar(engine, index) {
  return Number.isInteger(index) && engine.AtlasTourBridge?.navigateTo(index) === true;
}
