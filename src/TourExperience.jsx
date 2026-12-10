import { useCallback, useEffect, useState } from 'react';
import { LiveMap } from './LiveMap.jsx';
import { PanoramaControls } from './PanoramaControls.jsx';
import { TourSidebar } from './TourSidebar.jsx';
import { PromoVideoModal } from './PromoVideoModal.jsx';
import { ExploreModal } from './ExploreModal.jsx';
import { subscribePromoRequests } from './modal-session.mjs';

export function TourExperience({ engine }) {
  const [modal, setModal] = useState(null);
  const open = useCallback(kind => {
    if (kind === 'promo') engine.AtlasTourBridge?.setPromoPlaybackBlocked(true);
    setModal(current => current === kind ? current : kind);
  }, [engine]);
  useEffect(() => subscribePromoRequests(engine, () => open('promo')), [engine, open]);
  const closePromo = useCallback(() => {
    setModal(null);
    engine.AtlasTourBridge?.setPromoPlaybackBlocked(false);
  }, [engine]);
  return <>
    <TourSidebar engine={engine} onExplore={open} />
    <LiveMap engine={engine} />
    <PanoramaControls engine={engine} />
    <PromoVideoModal engine={engine} open={modal === 'promo'} onClose={closePromo} />
    <ExploreModal engine={engine} kind={modal} onClose={() => setModal(null)} />
  </>;
}
