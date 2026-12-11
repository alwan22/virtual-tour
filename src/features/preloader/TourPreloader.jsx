import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isolatedGestures } from '../../shared/ui-gestures.mjs';
import { finishLoading, readLoading, runCurtain, skipLoading, subscribeLoading } from './preloader-model.mjs';

export function TourPreloader({ engine, onComplete }) {
  const [loading, setLoading] = useState(() => readLoading(engine));
  const [phase, setPhase] = useState(() => engine.AtlasTourLoadingFinished ? 'complete' : 'loading');
  const [recovery, setRecovery] = useState(false);
  const curtain = useRef(null);
  const localFile = engine.location.protocol === 'file:';
  const skip = skipLoading(engine);
  useLayoutEffect(() => {
    // Keep the static white bootstrap until this React curtain is in the DOM.
    engine.AtlasTourBootstrap?.curtain?.remove();
  }, [engine]);
  useEffect(() => subscribeLoading(engine, setLoading), [engine]);
  useEffect(() => {
    if (loading.ready || localFile || phase === 'complete') return;
    const timer = engine.setTimeout(() => setRecovery(true), 45000);
    return () => engine.clearTimeout(timer);
  }, [engine, loading.ready, localFile, phase]);
  useLayoutEffect(() => {
    if (!loading.ready || engine.AtlasTourLoadingFinished) return;
    setPhase('exiting');
    return runCurtain(engine, curtain.current, () => setPhase('complete'));
  }, [engine, loading.ready]);
  useLayoutEffect(() => {
    if (phase !== 'complete') return;
    finishLoading(engine);
    onComplete();
  }, [engine, phase, onComplete]);

  return <div {...isolatedGestures} id="preloadContainer" ref={curtain} data-preloader-owner="react" data-phase={phase} hidden={phase === 'complete' || (skip && !recovery)}>
    <div className="tour-preloader">
      <span className="tour-preloader-value" id="tour-preloader-value" aria-hidden="true" hidden={localFile}>{loading.progress}%</span>
      <div className="tour-preloader-line" id="tour-preloader-line" role="progressbar" aria-label="Memuat tur virtual" aria-valuemin="0" aria-valuemax="100" aria-valuenow={loading.progress} hidden={localFile}>
        <span className="tour-preloader-fill" id="tour-preloader-fill" style={{ transform:'scaleX(' + loading.progress / 100 + ')' }} />
      </div>
      <div className="tour-preloader-recovery" id="tour-preloader-recovery" hidden={!localFile && (!recovery || loading.ready)}>
        <p id="tour-preloader-message" role="status">{localFile ? 'Buka tur melalui server lokal agar panorama dapat dimuat.' : 'Tur masih dimuat.'}</p>
        <button type="button" id="tour-preloader-retry" hidden={localFile} onClick={() => engine.location.reload()}>Muat ulang</button>
      </div>
    </div>
  </div>;
}
