// A delayed React mount must still receive the preloader's completed handoff.
export function subscribePromoRequests(engine, openPromo) {
  const open = () => openPromo();
  engine.addEventListener('atlas-tour:loading-finished', open);
  engine.addEventListener('atlas-tour:open-promo', open);
  if (engine.AtlasTourLoadingFinished) open();
  return () => {
    engine.removeEventListener('atlas-tour:loading-finished', open);
    engine.removeEventListener('atlas-tour:open-promo', open);
  };
}

export function safeContentUrl(value, base) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const url = new URL(value, base);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}
