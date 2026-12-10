import { useCallback, useEffect, useState } from 'react';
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
    <PromoVideoModal engine={engine} open={modal === 'promo'} onClose={closePromo} />
    <ExploreModal engine={engine} kind={modal} onClose={() => setModal(null)} />
  </>;
}
