import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { TourPreloader } from '../features/preloader/TourPreloader.jsx';
import { LiveMap } from '../features/live-map/LiveMap.jsx';
import { PanoramaControls } from '../features/panorama-controls/PanoramaControls.jsx';
import { TourSidebar } from '../features/sidebar/TourSidebar.jsx';
import { PromoVideoModal } from '../features/promo-video/PromoVideoModal.jsx';
import { ExploreModal } from './ExploreModal.jsx';
import { subscribePromoRequests } from '../shared/modal-session.mjs';

export function TourExperience({ engine }) {
  const [modal, setModal] = useState(null);
  const [loadingFinished, setLoadingFinished] = useState(() => Boolean(engine.AtlasTourLoadingFinished));
  const loaded = useCallback(() => setLoadingFinished(true), []);
  useLayoutEffect(() => {
    // React has committed replacement dialogs, so the engine always sees a
    // promo element and keeps its existing initial playback gate engaged.
    engine.AtlasTourBootstrap?.promoGate?.remove();
  }, [engine]);
  const open = useCallback(kind => {
    if (!engine.AtlasTourLoadingFinished) return;
    if (kind === 'promo') engine.AtlasTourBridge?.setPromoPlaybackBlocked(true);
    setModal(current => current === kind ? current : kind);
  }, [engine]);
  useEffect(() => subscribePromoRequests(engine, () => open('promo')), [engine, open]);
  const closePromo = useCallback(() => {
    setModal(null);
    engine.AtlasTourBridge?.setPromoPlaybackBlocked(false);
  }, [engine]);
  return <>
    <TourPreloader engine={engine} onComplete={loaded} />
    <div style={{ display: 'contents' }} inert={!loadingFinished}>
    <TourSidebar engine={engine} onExplore={open} />
    <LiveMap engine={engine} />
    <PanoramaControls engine={engine} />
    </div>
    <PromoVideoModal engine={engine} open={modal === 'promo'} onClose={closePromo} />
    <ExploreModal engine={engine} kind={modal} onClose={() => setModal(null)} />
  </>;
}
