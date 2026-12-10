export function createTourUrl(pageAddress, base = './', { reactSidebar = false, reactModals = false } = {}) {
  const page = new URL(pageAddress);
  const assetBase = new URL(base, page);
  const engine = new URL('tour/index.htm', assetBase);
  engine.search = page.search;
  if (reactSidebar || reactModals) engine.searchParams.set('atlas-ui', reactModals ? 'react-modals' : 'react-sidebar');
  engine.hash = page.hash;
  return engine.href;
}
