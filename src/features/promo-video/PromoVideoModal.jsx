import { useLayoutEffect, useRef, useState } from 'react';
import { ModalDialog, CloseIcon } from '../../shared/ModalDialog.jsx';
import { mountPromoPlayer } from './youtube-player.mjs';

export function PromoVideoModal({ engine, open, onClose }) {
  const slot = useRef(null);
  const dispose = useRef(() => {});
  const [error, setError] = useState(false);
  const close = () => engine.document.getElementById('promo-video-dialog')?.close();
  useLayoutEffect(() => {
    if (!open) return;
    setError(false);
    const dialog = engine.document.getElementById('promo-video-dialog');
    dispose.current = mountPromoPlayer(engine, slot.current, engine.AtlasPromoSource, close, () => setError(true));
    const animation = !engine.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? dialog.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' }) : null;
    return () => { animation?.cancel(); dispose.current(); };
  }, [engine, open]);
  function closed() {
    // Stop audio and invalidate old callbacks before releasing the tour gate.
    dispose.current();
    if (open) onClose();
  }
  return <ModalDialog engine={engine} open={open} onClose={closed} closeOnBackdrop
    className="promo-video" id="promo-video-dialog" aria-label="Video promosi Atlas Arcadia">
    <button className="promo-video-close" id="promo-video-close" type="button" autoFocus aria-label="Tutup video dan lanjutkan tur" onClick={close}><CloseIcon /></button>
    <div ref={slot} className="promo-video-player-slot" />
    {error && <p className="ql-explore-note" role="status">Video tidak dapat dimuat. Tutup pop-up untuk melanjutkan tur.</p>}
  </ModalDialog>;
}
