import { useEffect, useMemo, useRef, useState } from 'react';
import { groupScenes, navigateFromSidebar, readTourSidebar, subscribeTourSidebar } from './tour-sidebar.mjs';
import { SidebarIcon as Icon } from './sidebar-icons.jsx';

// UI gestures must not reach the player's document-level gesture handlers.
const stopTourGesture = event => event.stopPropagation();
const isolatedGestures = {
  onClick: stopTourGesture, onPointerDown: stopTourGesture, onPointerUp: stopTourGesture,
  onMouseDown: stopTourGesture, onMouseUp: stopTourGesture,
  onTouchStart: stopTourGesture, onTouchEnd: stopTourGesture,
};

export function TourSidebar({ engine }) {
  const config = engine.ATLAS_TOUR_CONFIG || {};
  const [snapshot, setSnapshot] = useState(() => readTourSidebar(engine));
  const groups = useMemo(() => groupScenes(snapshot.scenes), [snapshot.scenes]);
  const active = snapshot.scenes.find(scene => snapshot.index != null && Number(scene.index) === Number(snapshot.index));
  const activeGroup = active && (groups.find(group => group.scenes.includes(active))?.id);
  const [expanded, setExpanded] = useState(null);
  const [mobile, setMobile] = useState(() => engine.matchMedia('(max-width: 1023px)').matches);
  const [open, setOpen] = useState(() => !engine.matchMedia('(max-width: 1023px)').matches);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState('');
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const closeButton = useRef(null);
  const previousFocus = useRef(null);
  const restoreFocus = useRef(false);
  const dialogTrigger = useRef(null);

  useEffect(() => subscribeTourSidebar(engine, setSnapshot), [engine]);
  useEffect(() => {
    const query = engine.matchMedia('(max-width: 1023px)');
    const change = () => { setMobile(query.matches); setOpen(!query.matches); };
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, [engine]);

  useEffect(() => {
    if (activeGroup) setExpanded(activeGroup);
    else if (groups.length) setExpanded(groups.some(group => group.id === 'ground') ? 'ground' : groups[0].id);
  }, [snapshot.index, activeGroup, groups]);

  useEffect(() => {
    if (pending == null) return;
    if (Number(snapshot.index) === pending && snapshot.index != null) { setPending(null); return; }
    const timer = engine.setTimeout(() => {
      setPending(null);
      setNotice('Perpindahan panorama belum terkonfirmasi. Coba pilih spot kembali.');
    }, 12000);
    return () => engine.clearTimeout(timer);
  }, [pending, snapshot.index, engine]);

  useEffect(() => {
    if (!notice) return;
    const timer = engine.setTimeout(() => setNotice(''), 3800);
    return () => engine.clearTimeout(timer);
  }, [notice, engine]);

  useEffect(() => {
    if (!open) return;
    const handle = engine.requestAnimationFrame(() => {
      root.current?.querySelector('.ql-point-item.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    return () => engine.cancelAnimationFrame(handle);
  }, [snapshot.index, open, expanded, engine]);

  useEffect(() => {
    const document = engine.document;
    document.body.classList.toggle('ql-drawer-open', mobile && open);
    const focusFrame = engine.requestAnimationFrame(() => {
      if (document.querySelector('dialog[open]')) return;
      if (mobile && open) closeButton.current?.focus({ preventScroll: true });
      else if (!open && restoreFocus.current) {
        const previous = previousFocus.current;
        const usable = previous?.isConnected && previous.matches('button, a[href], [tabindex]') && !previous.closest('[inert]');
        (usable ? previous : trigger.current)?.focus({ preventScroll: true });
        restoreFocus.current = false;
      }
    });
    function keydown(event) {
      if (!open || document.querySelector('dialog[open]')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        restoreFocus.current = true;
        setOpen(false);
      } else if (mobile && event.key === 'Tab') {
        const elements = [...root.current.querySelectorAll('button:not([disabled]), a[href]')]
          .filter(element => !element.closest('[inert]') && element.getClientRects().length);
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }
    document.addEventListener('keydown', keydown);
    return () => { engine.cancelAnimationFrame(focusFrame); document.removeEventListener('keydown', keydown); document.body.classList.remove('ql-drawer-open'); };
  }, [engine, mobile, open]);

  useEffect(() => {
    const dialogs = [...engine.document.querySelectorAll('#ql-explore-dialog, #promo-video-dialog')];
    let focusFrame;
    const restore = () => {
      if (!dialogTrigger.current) return;
      focusFrame = engine.requestAnimationFrame(() => {
        const button = dialogTrigger.current;
        (mobile ? trigger.current : button)?.focus({ preventScroll: true });
        dialogTrigger.current = null;
      });
    };
    dialogs.forEach(dialog => dialog.addEventListener('close', restore));
    return () => {
      engine.cancelAnimationFrame(focusFrame);
      dialogs.forEach(dialog => dialog.removeEventListener('close', restore));
    };
  }, [engine, mobile]);

  function close(restore = true) { restoreFocus.current = restore; setOpen(false); }
  function show() { previousFocus.current = engine.document.activeElement; setOpen(true); }
  function navigate(index) {
    if (!navigateFromSidebar(engine, Number(index))) {
      setNotice('Panorama belum siap. Coba kembali setelah tur selesai dimuat.');
      return;
    }
    setPending(Number(index) === Number(snapshot.index) && snapshot.index != null ? null : Number(index));
    if (mobile) close();
  }
  function explore(kind, button) {
    dialogTrigger.current = button;
    if (mobile) close(false);
    engine.AtlasSidebarUI.open(kind);
  }
  const items = [
    { kind: 'promo', label: 'Jelajahi', icon: 'video' },
    { kind: 'map', label: 'Map Lokasi', icon: 'map' },
    { kind: 'brochure', label: 'E-Brosur', icon: 'brochure' },
  ];
  let hasVideo = false;
  try { hasVideo = Boolean(config.videoUrl) && ['https:', 'http:'].includes(new URL(config.videoUrl, engine.document.baseURI).protocol); } catch { /* Invalid optional preview URLs are omitted. */ }
  if (hasVideo) {
    items.push({ kind: 'video', label: 'Video Preview', icon: 'video' });
  }
  const hasContacts = (config.marketingContacts || []).some(contact =>
    /^62\d{8,13}$/.test(String(contact.number || '').replace(/\D/g, '').replace(/^0/, '62')));
  const groupLabel = groups.find(group => group.id === activeGroup)?.label || 'Lainnya';

  return <>
    <div {...isolatedGestures} id="ql-sidebar-backdrop" className="ql-sidebar-backdrop" hidden={!mobile || !open} onClick={event => { event.stopPropagation(); close(); }} />
    <button {...isolatedGestures} ref={trigger} id="ql-sidebar-toggle" className="ql-sidebar-toggle" type="button"
      aria-controls="ql-sidebar-container" aria-expanded={open} aria-label={open ? 'Tutup navigasi' : 'Buka navigasi'}
      tabIndex={open ? -1 : 0} onClick={event => { event.stopPropagation(); show(); }}><Icon name="menu" /><span>Jelajahi Spot</span></button>
    <aside {...isolatedGestures} ref={root} id="ql-sidebar-container" data-sidebar-owner="react"
      className={['ql-sidebar', open && 'is-open', snapshot.scenes.length && 'is-ready', logoLoaded && 'has-logo'].filter(Boolean).join(' ')}
      role={mobile && open ? 'dialog' : 'complementary'} aria-modal={mobile && open ? true : undefined}
      aria-label="Navigasi virtual tour 360 derajat" aria-hidden={!open} inert={!open}>
      <header className="ql-sidebar-header">
        <div className="ql-brand" aria-label={config.brand || 'Atlas Arcadia'}>
          <span className="ql-brand-kicker">ATLAS</span><span className="ql-brand-name" id="ql-brand-text">ARCADIA</span>
          {!logoFailed && <img className="ql-brand-image" src={config.logoUrl || 'arcadia.logo.png'} alt={config.brand || 'Atlas Arcadia'}
            hidden={!logoLoaded} onLoad={() => setLogoLoaded(true)} onError={() => setLogoFailed(true)} />}
        </div>
        <button ref={closeButton} className="ql-close-btn" id="ql-collapse-toggle" type="button" aria-label="Tutup navigasi"
          aria-controls="ql-sidebar-container" aria-expanded={open} onClick={() => close()}><Icon name="close" /></button>
      </header>
      <nav className="ql-sidebar-nav" aria-label="Daftar panorama">
        <div className="ql-section-head"><h2 className="ql-section-title">Explore Locations</h2>
          <span className="ql-section-count" id="ql-total-spots-label">{snapshot.scenes.length || '—'} Spots</span></div>
        <div className="ql-zone-list" id="ql-zone-list">
          {!groups.length && <p className="ql-empty-message">Memuat daftar panorama...</p>}
          {groups.map(group => <section key={group.id} className={['ql-zone-block', expanded === group.id && 'open', activeGroup === group.id && 'has-active-scene'].filter(Boolean).join(' ')} data-zone-id={group.id}>
            <button className="ql-zone-header" type="button" title={group.label} aria-controls={'ql-zone-' + group.id}
              aria-expanded={expanded === group.id} onClick={() => setExpanded(expanded === group.id ? null : group.id)}>
              <Icon className="ql-chevron" name="chevron" /><span className="ql-zone-name">{group.label}</span>
              <span className="ql-zone-count">({String(group.scenes.length).padStart(2, '0')})</span>
            </button>
            <div className="ql-zone-points" id={'ql-zone-' + group.id} hidden={expanded !== group.id} inert={expanded !== group.id}>
              {group.scenes.map(scene => <button key={scene.id || scene.index} className={['ql-point-item', active === scene && 'active', pending === Number(scene.index) && 'is-loading'].filter(Boolean).join(' ')}
                type="button" title={scene.title} data-media-index={scene.index} data-scene-id={scene.id}
                aria-current={active === scene ? 'location' : undefined} aria-busy={pending === Number(scene.index) ? true : undefined}
                onClick={() => navigate(scene.index)}><span className="ql-point-dot" aria-hidden="true" /><span className="ql-point-name">{scene.title}</span></button>)}
            </div>
          </section>)}
        </div>
        <p id="ql-sidebar-status" className="ql-sr-only" role="status" aria-live="polite">{active ? groupLabel + ' · ' + active.title : 'Memuat daftar panorama...'}</p>
      </nav>
      <footer className="ql-sidebar-footer">
        <div className="ql-explore-links" id="ql-explore-links">{items.map(item => <button key={item.kind} className="ql-explore-item" type="button"
          aria-haspopup="dialog" aria-controls={item.kind === 'promo' ? 'promo-video-dialog' : 'ql-explore-dialog'} onClick={event => explore(item.kind, event.currentTarget)}>
          <Icon className="ql-explore-icon" name={item.icon} /><span className="ql-explore-name">{item.label}</span><Icon className="ql-explore-arrow" name="arrowUpRight" /></button>)}</div>
        <button className="ql-marketing-cta" id="ql-marketing-cta" type="button" hidden={!hasContacts} aria-haspopup="dialog" aria-controls="ql-explore-dialog" onClick={event => explore('contacts', event.currentTarget)}>
          <Icon className="ql-cta-icon" name="whatsapp" /><span className="ql-cta-label">Hubungi Marketing</span><Icon className="ql-cta-arrow" name="arrowRight" />
        </button>
      </footer>
    </aside>
    {notice && <div id="ql-tour-toast" className="ql-toast-notice is-visible" role="status" aria-live="polite">{notice}</div>}
  </>;
}
