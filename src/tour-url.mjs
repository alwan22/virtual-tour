export function createTourUrl(pageAddress, base = './') {
  const page = new URL(pageAddress);
  const assetBase = new URL(base, page);
  const engine = new URL('tour/index.htm', assetBase);
  engine.search = page.search;
  engine.hash = page.hash;
  return engine.href;
}
