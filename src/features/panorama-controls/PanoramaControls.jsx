import { useEffect, useState } from 'react';
import { SidebarIcon as Icon } from '../../shared/icons.jsx';
import { isolatedGestures } from '../../shared/ui-gestures.mjs';
import { readPanoramaControls, subscribePanoramaControls, toggleBridgeControl, toggleTourFullscreen } from './panorama-controls.mjs';

export function PanoramaControls({ engine }) {
  const [state, setState] = useState(() => readPanoramaControls(engine));
  const [notice, setNotice] = useState('');
  useEffect(() => subscribePanoramaControls(engine, setState), [engine]);
  useEffect(() => {
    if (!notice) return;
    const timer = engine.setTimeout(() => setNotice(''), 3800);
    return () => engine.clearTimeout(timer);
  }, [engine, notice]);
  function toggle(kind) {
    if (!toggleBridgeControl(engine, kind)) {
      setNotice(kind === 'sound' ? 'Pengaturan suara belum tersedia sebelum tur dimuat.' : 'Giroskop belum dapat digunakan pada perangkat ini.');
      return;
    }
    setState(readPanoramaControls(engine));
  }
  function fullscreen() {
    try {
      const action = toggleTourFullscreen(engine);
      action?.catch(() => setNotice('Browser membatasi akses fullscreen.'));
    } catch { setNotice('Browser membatasi akses fullscreen.'); }
  }
  const soundLabel = state.muted ? 'Nyalakan suara' : 'Matikan suara';
  const gyroLabel = state.gyroscope ? 'Matikan giroskop' : 'Aktifkan giroskop';
  const fullLabel = state.fullscreen ? 'Keluar fullscreen' : 'Fullscreen';
  return <>
    <button {...isolatedGestures} id="ql-btn-fullscreen" data-control-owner="react" type="button"
      className={'ql-control-btn ql-top-fullscreen' + (state.fullscreen ? ' active' : '')}
      hidden={!state.fullscreenEnabled} title={fullLabel} aria-label={fullLabel} aria-pressed={state.fullscreen}
      onClick={event => { event.stopPropagation(); fullscreen(); }}><Icon name="fullscreen" className="ql-control-icon" /></button>
    <div {...isolatedGestures} id="ql-panorama-controls" className="ql-panorama-controls" role="group" aria-label="Kontrol panorama" data-control-owner="react">
      <button id="ql-btn-sound" className={'ql-control-btn' + (state.muted ? ' active' : '')} type="button" title={soundLabel} aria-label={soundLabel}
        aria-pressed={Boolean(state.muted)} onClick={() => toggle('sound')}><Icon name={state.muted ? 'mute' : 'sound'} className="ql-control-icon" /></button>
      <button id="ql-btn-gyro" className={'ql-control-btn' + (state.gyroscope ? ' active' : '')} type="button" title={gyroLabel} aria-label={gyroLabel}
        hidden={state.gyroscope == null} aria-pressed={Boolean(state.gyroscope)} onClick={() => toggle('gyro')}><Icon name="gyro" className="ql-control-icon" /></button>
    </div>
    {notice && <div id="ql-controls-toast" className="ql-toast-notice is-visible" role="status" aria-live="polite">{notice}</div>}
  </>;
}
