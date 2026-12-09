import { useEffect, useRef, useState } from 'react';
import { createTourUrl } from './tour-url.mjs';
import { bindTourFrame } from './frame-session.mjs';

export function LegacyTourFrame() {
  const frameRef = useRef(null);
  // Keep src stable through React renders: only the engine owns its lifecycle.
  const [source] = useState(() =>
    createTourUrl(window.location.href, import.meta.env.BASE_URL),
  );

  useEffect(() => bindTourFrame(frameRef.current, window), []);

  return (
    <iframe
      ref={frameRef}
      className="tour-frame"
      src={source}
      title="Panorama interaktif Atlas Arcadia"
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture; accelerometer; gyroscope; clipboard-write; web-share; xr-spatial-tracking"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
