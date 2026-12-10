import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createTourUrl } from './tour-url.mjs';
import { bindTourFrame } from './frame-session.mjs';
import { bindSidebarDocument } from './tour-sidebar.mjs';
import { TourSidebar } from './TourSidebar.jsx';

export function LegacyTourFrame() {
  const frameRef = useRef(null);
  const [engineDocument, setEngineDocument] = useState(null);
  // A sidebar update must never recreate the player or restart its entrance.
  const [source] = useState(() =>
    createTourUrl(window.location.href, import.meta.env.BASE_URL, { reactSidebar: true }),
  );

  useEffect(() => {
    const detachSession = bindTourFrame(frameRef.current, window);
    const detachSidebar = bindSidebarDocument(frameRef.current, setEngineDocument);
    return () => { detachSidebar(); detachSession(); };
  }, []);

  return (
    <>
      <iframe
        ref={frameRef}
        className="tour-frame"
        src={source}
        title="Panorama interaktif Atlas Arcadia"
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture; accelerometer; gyroscope; clipboard-write; web-share; xr-spatial-tracking"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
      {engineDocument && createPortal(
        <TourSidebar engine={engineDocument.defaultView} />,
        engineDocument.body,
      )}
    </>
  );
}
