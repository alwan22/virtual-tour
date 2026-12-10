export function createTourUrl(pageAddress, base = './', { reactSidebar = false } = {}) {
  const page = new URL(pageAddress);
  const assetBase = new URL(base, page);
  const engine = new URL('tour/index.htm', assetBase);
  engine.search = page.search;
  if (reactSidebar) engine.searchParams.set('atlas-ui', 'react-sidebar');
  engine.hash = page.hash;
  return engine.href;
}
