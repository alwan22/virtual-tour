import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RecoveryMessage } from '../../shared/RecoveryMessage.jsx';
import { CloseIcon } from '../../shared/ModalDialog.jsx';
import { bindBrochureGestures, clampZoom, fitPage } from './brochure-model.mjs';

export function BrochureGallery({ engine, pages, onClose }) {
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [thumbnailsOpen, setThumbnailsOpen] = useState(false);
  const [image, setImage] = useState({ index: -1, width: 0, height: 0, error: false });
  const [size, setSize] = useState({ width: 0, height: 0 });
  const stage = useRef(null);
  const thumbnailBar = useRef(null);
  const pagesButton = useRef(null);
  const anchor = useRef(null);
  const current = useRef(null);
  const loaded = image.attempt === attempt && image.index === index && image.width > 0 && !image.error;
  const dimensions = loaded ? fitPage(size.width, size.height, image.width, image.height, zoom) : null;
  const failed = image.index === index && image.attempt === attempt && image.error;
  useEffect(() => {
    if (loaded || failed) return;
    const timer = engine.setTimeout(() => setImage({ index, attempt, width: 0, height: 0, error: true }), 20000);
    return () => engine.clearTimeout(timer);
  }, [engine, index, attempt, loaded, failed]);
  function retry() { setAttempt(value => value + 1); }
  current.current = { index, zoom, loaded, dimensions, total: pages.length };

  const showPage = useCallback(next => {
    if (next < 0 || next >= current.current.total) return;
    anchor.current = null;
    setIndex(next);
    setZoom(1);
    stage.current.scrollLeft = stage.current.scrollTop = 0;
  }, []);
  const changeZoom = useCallback(next => {
    const state = current.current;
    if (!state.loaded) return;
    const node = stage.current, layout = state.dimensions;
    if (layout) anchor.current = {
      x: (node.scrollLeft + node.clientWidth / 2 - (layout.canvasWidth - layout.imageWidth) / 2) / (layout.imageWidth || 1),
      y: (node.scrollTop + node.clientHeight / 2 - (layout.canvasHeight - layout.imageHeight) / 2) / (layout.imageHeight || 1),
    };
    setZoom(clampZoom(next));
  }, []);
  useEffect(() => {
    const node = stage.current;
    const resize = new engine.ResizeObserver(() => setSize({ width: node.clientWidth, height: node.clientHeight }));
    resize.observe(node);
    return () => resize.disconnect();
  }, [engine]);
  useEffect(() => bindBrochureGestures(stage.current, { getState: () => current.current, showPage, setZoom: changeZoom }), [showPage, changeZoom]);
  useLayoutEffect(() => {
    const node = stage.current;
    if (zoom === 1) { node.scrollLeft = node.scrollTop = 0; anchor.current = null; }
    else if (anchor.current && dimensions) {
      const point = anchor.current;
      node.scrollLeft = point.x * dimensions.imageWidth + (dimensions.canvasWidth - dimensions.imageWidth) / 2 - node.clientWidth / 2;
      node.scrollTop = point.y * dimensions.imageHeight + (dimensions.canvasHeight - dimensions.imageHeight) / 2 - node.clientHeight / 2;
      anchor.current = null;
    }
  }, [zoom, dimensions?.imageWidth, dimensions?.imageHeight]);
  useEffect(() => {
    if (thumbnailsOpen) thumbnailBar.current?.children[index]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [thumbnailsOpen, index]);
  const page = pages[index];
  function keydown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' && zoom === 1) showPage(index - 1);
    else if (event.key === 'ArrowRight' && zoom === 1) showPage(index + 1);
    else if (event.key === '+' || event.key === '=') changeZoom(zoom + .5);
    else if (event.key === '-') changeZoom(zoom - .5);
    else if (event.key === '0') changeZoom(1);
    else return;
    event.preventDefault(); event.stopPropagation();
  }
  const status = failed ? 'Halaman tidak dapat dimuat.' : loaded ? '' : 'Memuat halaman…';
  return <section className="brochure-gallery" aria-label="Galeri e-brosur" onKeyDown={keydown}>
    <button className="brochure-close" type="button" aria-label="Tutup e-brosur" autoFocus onClick={onClose}><CloseIcon /></button>
    <div className="brochure-toolbar">
      <button ref={pagesButton} className="brochure-pages-toggle" type="button" aria-expanded={thumbnailsOpen} aria-controls="brochure-thumbnails" onClick={() => setThumbnailsOpen(!thumbnailsOpen)}>Halaman</button>
      <div className="brochure-navigation" role="group" aria-label="Navigasi halaman">
        <button type="button" aria-label="Halaman sebelumnya" disabled={index === 0} onClick={() => showPage(index - 1)}>←</button>
        <span className="brochure-counter" aria-live="polite" aria-atomic="true">{index + 1} / {pages.length}</span>
        <button type="button" aria-label="Halaman berikutnya" disabled={index === pages.length - 1} onClick={() => showPage(index + 1)}>→</button>
      </div>
      <div className="brochure-zoom" role="group" aria-label="Zoom brosur">
        <button type="button" aria-label="Perkecil brosur" disabled={!loaded || zoom <= 1} onClick={() => changeZoom(zoom - .5)}>−</button>
        <button type="button" data-action="reset" aria-label="Sesuaikan halaman ke layar" disabled={!loaded} onClick={() => changeZoom(1)}>{Math.round(zoom * 100)}%</button>
        <button type="button" aria-label="Perbesar brosur" disabled={!loaded || zoom >= 4} onClick={() => changeZoom(zoom + .5)}>+</button>
      </div>
    </div>
    <div ref={stage} className={'brochure-stage' + (zoom > 1 ? ' is-zoomed' : '')} tabIndex={0} role="group" aria-busy={!loaded && !failed}
      aria-label="Halaman brosur. Geser untuk pindah halaman, atau gunakan panah kiri dan kanan. Gunakan plus dan minus untuk zoom." onDoubleClick={() => changeZoom(zoom > 1 ? 1 : 2)}>
      {failed && <RecoveryMessage message="Halaman tidak dapat dimuat. Coba lagi atau pilih halaman lain." onRetry={retry} retryLabel="Coba lagi halaman" />}
      <div className="brochure-canvas" style={dimensions ? { width: dimensions.canvasWidth, height: dimensions.canvasHeight } : undefined}>
        <img key={index + ':' + attempt} className="brochure-image" src={page.url} alt={page.label + ', halaman ' + (index + 1)} draggable={false} hidden={!loaded}
          style={dimensions ? { width: dimensions.imageWidth, height: dimensions.imageHeight } : undefined}
          onLoad={event => setImage({ index, attempt, width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight, error: false })}
          onError={() => setImage({ index, attempt, width: 0, height: 0, error: true })} />
      </div>
    </div>
    <div className="brochure-caption"><strong className="brochure-page-label">{page.label}</strong><span className="brochure-status" role="status">{status}</span></div>
    <div ref={thumbnailBar} className="brochure-thumbnails" id="brochure-thumbnails" role="group" aria-label="Pilih halaman brosur" hidden={!thumbnailsOpen}>
      {pages.map((item, number) => <button key={item.url} type="button" className="brochure-thumbnail" aria-label={'Halaman ' + (number + 1) + ': ' + item.label} aria-pressed={index === number}
        onClick={() => { showPage(number); setThumbnailsOpen(false); pagesButton.current.focus({ preventScroll: true }); }}>
        <img src={item.url} alt="" loading="lazy" draggable={false} /><span>{number + 1}</span>
      </button>)}
    </div>
  </section>;
}
