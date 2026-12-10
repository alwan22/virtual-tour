export function createTourUrl(pageAddress, base = './', { reactSidebar = false, reactModals = false, reactControls = false } = {}) {
  const page = new URL(pageAddress);
  const assetBase = new URL(base, page);
  const engine = new URL('tour/index.htm', assetBase);
  engine.search = page.search;
  if (reactSidebar || reactModals || reactControls) engine.searchParams.set('atlas-ui', reactControls ? 'react-controls' : reactModals ? 'react-modals' : 'react-sidebar');
  engine.hash = page.hash;
  return engine.href;
}
