import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { createTourUrl } from './tour-url.mjs';
import { bindTourFrame } from './frame-session.mjs';
import { bindTourDocument } from './document-session.mjs';
import { RecoveryMessage } from '../shared/RecoveryMessage.jsx';
import { TourErrorBoundary } from './TourErrorBoundary.jsx';
import { TourExperience } from '../app/TourExperience.jsx';

export function LegacyTourFrame() {
  const frameRef = useRef(null);
  const [portalTarget, setPortalTarget] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  // UI renders must never recreate the player or restart its entrance.
  const [source, setSource] = useState(() =>
    createTourUrl(window.location.href, import.meta.env.BASE_URL),
  );

  useEffect(() => {
    const detachSession = bindTourFrame(frameRef.current, window);
    let timer;
    function armRecovery() {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setFailed(true), 30000);
    }
    let target;
    const detachSidebar = bindTourDocument(frameRef.current, document => {
      window.clearTimeout(timer);
      setFailed(false);
      target?.remove();
      // React delegates events here, before they can reach engine body handlers.
      target = document.createElement('div');
      target.id = 'atlas-react-ui';
      document.body.appendChild(target);
      setPortalTarget(target);
    }, {
      onPending: armRecovery,
      // WindowProxy survives iframe navigation; deferred cleanup would otherwise
      // cancel old timer IDs against the new document's timer registry.
      onPageHide: () => flushSync(() => setPortalTarget(null)),
    });
    return () => { window.clearTimeout(timer); detachSidebar(); detachSession(); target?.remove(); };
  }, [attempt]);

  function retry() {
    setSource(createTourUrl(window.location.href, import.meta.env.BASE_URL));
    setPortalTarget(null);
    setFailed(false);
    setAttempt(value => value + 1);
  }
  return <>
    <iframe key={attempt} ref={frameRef} onError={() => setFailed(true)} className="tour-frame" src={source}
      title="Panorama interaktif Atlas Arcadia"
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture; accelerometer; gyroscope; clipboard-write; web-share; xr-spatial-tracking"
      allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    {failed && <section className="tour-shell-recovery" aria-label="Pemulihan tur">
      <RecoveryMessage message="Tur tidak dapat dimuat. Periksa koneksi Anda lalu coba lagi." onRetry={retry} retryLabel="Muat ulang tur" />
    </section>}
    {portalTarget && createPortal(
      <TourErrorBoundary key={attempt} onFailure={() => setFailed(true)}>
        <TourExperience engine={portalTarget.ownerDocument.defaultView} />
      </TourErrorBoundary>,
      portalTarget,
    )}
  </>;
}
