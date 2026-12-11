export function createTourUrl(pageAddress, base = './') {
  const page = new URL(pageAddress);
  const engine = new URL('tour/index.htm', new URL(base, page));
  // Keep encoded scene names intact; URLSearchParams would rewrite %20 to +.
  const query = page.search.slice(1).split('&').filter(part => {
    if (!part) return false;
    try { return !['atlas-ui', 'atlas-shell'].includes(decodeURIComponent(part.split('=')[0]).toLowerCase()); }
    catch { return true; }
  });
  query.push('atlas-shell=react');
  engine.search = query.join('&');
  engine.hash = page.hash;
  return engine.href;
}
