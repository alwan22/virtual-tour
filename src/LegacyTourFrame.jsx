import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createTourUrl } from './tour-url.mjs';
import { bindTourFrame } from './frame-session.mjs';
import { bindSidebarDocument } from './tour-sidebar.mjs';
import { TourExperience } from './TourExperience.jsx';

export function LegacyTourFrame() {
  const frameRef = useRef(null);
  const [portalTarget, setPortalTarget] = useState(null);
  // UI renders must never recreate the player or restart its entrance.
  const [source] = useState(() =>
    createTourUrl(window.location.href, import.meta.env.BASE_URL, { reactPreloader: true }),
  );

  useEffect(() => {
    const detachSession = bindTourFrame(frameRef.current, window);
    let target;
    const detachSidebar = bindSidebarDocument(frameRef.current, document => {
      target?.remove();
      // React delegates events here, before they can reach engine body handlers.
      target = document.createElement('div');
      target.id = 'atlas-react-ui';
      document.body.appendChild(target);
      setPortalTarget(target);
    });
    return () => { detachSidebar(); detachSession(); target?.remove(); };
  }, []);

  return <>
    <iframe ref={frameRef} className="tour-frame" src={source}
      title="Panorama interaktif Atlas Arcadia"
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture; accelerometer; gyroscope; clipboard-write; web-share; xr-spatial-tracking"
      allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
    {portalTarget && createPortal(
      <TourExperience engine={portalTarget.ownerDocument.defaultView} />,
      portalTarget,
    )}
  </>;
}
