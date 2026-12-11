import { useEffect, useMemo, useRef, useState } from 'react';
import { destinationPins, mapBounds, subscribeLiveMap } from './live-map-model.mjs';
import { navigateFromSidebar } from '../sidebar/tour-sidebar.mjs';
import { isolatedGestures } from '../../shared/ui-gestures.mjs';

export function LiveMap({ engine }) {
  const [collapsed, setCollapsed] = useState(true);
  const [expandedSize, setExpandedSize] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [feedback, setFeedback] = useState('');
  const current = useRef(null);
  const select = useRef(null);
  useEffect(() => subscribeLiveMap(engine, next => {
    current.current = next;
    setSnapshot(next);
  }, !collapsed, current.current), [engine, collapsed]);
  useEffect(() => setFeedback(''), [snapshot?.scene.id]);
  const scenes = snapshot?.scenes || [];
  const pins = useMemo(() => destinationPins(scenes), [snapshot?.scenes]);
  const scene = snapshot?.scene;
  const position = snapshot?.position;
  function navigate(index) {
    setFeedback('');
    if (navigateFromSidebar(engine, index)) return true;
    setFeedback('Spot belum bisa dibuka. Coba lagi.');
    return false;
  }
  function collapse(next) { setCollapsed(next); if (next) setExpandedSize(false); }
  const label = collapsed ? 'Buka Peta Live' : 'Ciutkan Peta Live';
  const sizeLabel = expandedSize ? 'Ukuran standar peta' : 'Perbesar peta live';
  const detail = scene?.group === 'interior' ? 'Interior Arcadia Clubhouse · Penanda gedung Clubhouse'
    : scene?.group === 'interior-kos' ? 'Interior Rumah Kos · Area Boulevard A'
    : scene?.group === 'aerial' ? 'Tampilan udara · Denah kawasan'
    : position ? 'Ground View · Perkiraan posisi' : 'Posisi belum dipetakan';
  return <aside {...isolatedGestures} id="live-map" data-map-owner="react" hidden={!scene} aria-label="Peta live Atlas Arcadia"
    className={'live-map' + (collapsed ? ' is-collapsed' : '') + (expandedSize ? ' is-expanded-size' : '')}>
    <header className="live-map-header"><div className="live-map-top-bar">
      <button className="live-map-toggle" id="live-map-toggle" type="button" aria-controls="live-map-content" aria-expanded={!collapsed} title={label} aria-label={label} onClick={() => collapse(!collapsed)}>
        <svg className="live-map-pin-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.6" /></svg>
        <span className="live-map-location" role="status"><strong id="live-map-label">{scene?.title || 'Entrance'}</strong></span>
        <span className="live-map-minimize-pill" aria-hidden="true">
          <svg className="live-map-icon-minus" viewBox="0 0 16 16"><path d="M3.5 8h9" /></svg>
          <svg className="live-map-icon-chevron" viewBox="0 0 16 16"><path d="m4 10 4-4 4 4" /></svg>
        </span>
      </button>
      <button className="live-map-size-btn" id="live-map-size-toggle" type="button" hidden aria-pressed={expandedSize} aria-label={sizeLabel} title={sizeLabel}
        onClick={() => { collapse(false); setExpandedSize(!expandedSize); }}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2H2v4m8-4h4v4M2 10v4h4m8-4v4h-4" /></svg>
      </button>
    </div></header>
    <div id="live-map-content" hidden={collapsed}>
      <p className="live-map-instruction" hidden>Pilih pin untuk pindah spot.</p>
      <div className="live-map-frame">
        <svg className="live-map-plan" id="live-map-plan" viewBox={[mapBounds.x,mapBounds.y,mapBounds.width,mapBounds.height].join(' ')} aria-hidden="true">
          <image href="assets/image/denah-live.svg?v=20261112b" x="165" y="205" width="945" height="760" />
          <g className="live-map-landmarks"><rect className="live-map-clubhouse-bg" x="688" y="726" width="302" height="78" rx="39" />
            <text className="live-map-clubhouse-label" x="839" y="777" textAnchor="middle">Clubhouse</text></g>
          <g className="live-map-guides" id="live-map-guides">{pins.filter(pin => pin.offset[0] || pin.offset[1]).map(pin =>
            <line key={pin.scene.id} x1={pin.from[0]} y1={pin.from[1]} x2={pin.x} y2={pin.y} />)}</g>
          <g id="live-map-marker" visibility={position ? 'visible' : 'hidden'} style={position ? { transform: 'translate(' + position[0] + 'px, ' + position[1] + 'px)' } : undefined}>
            <circle className="live-map-halo-outer" r="76" /><circle className="live-map-halo" r="46" />
            <g id="live-map-heading" style={{ visibility: snapshot?.hasHeading ? 'visible' : 'hidden', transform: 'rotate(' + (snapshot?.heading || 0) + 'deg)' }}>
              <circle r="108" fill="none" stroke="none" /><path d="M0 -84 14 -60 0 -65 -14 -60Z" /></g>
            <circle className="live-map-pin-core" r="26" />
          </g>
        </svg>
        <div className="live-map-destinations" id="live-map-destinations" role="group" aria-label="Pin tujuan pada denah">
          {pins.map(pin => <button key={pin.scene.id} type="button" className="live-map-destination" data-scene-id={pin.scene.id} title={pin.scene.title}
            aria-label={'Pindah ke ' + pin.scene.title} aria-current={pin.scene.id === scene?.id ? 'location' : undefined}
            style={{ left: pin.left + '%', top: pin.top + '%' }} onClick={() => navigate(pin.scene.index)} />)}
        </div>
      </div>
      <p className="live-map-detail" id="live-map-detail" hidden>{detail}</p>
      <form className="live-map-jump" id="live-map-jump" hidden onSubmit={event => { event.preventDefault(); if (select.current.value !== '' && navigate(Number(select.current.value))) event.currentTarget.reset(); }}>
        <select ref={select} id="live-map-jump-scene" aria-label="Pilih spot interior atau aerial" required defaultValue="">
          <option value="">Interior atau aerial</option>
          {[['interior','Interior Arcadia Clubhouse'],['interior-kos','Interior Rumah Kos'],['aerial','Aerial']].map(([id,name]) =>
            <optgroup key={id} label={name}>{scenes.filter(item => item.group === id).map(item => <option key={item.id} value={item.index}>{item.title}</option>)}</optgroup>)}
        </select><button type="submit">Pindah</button>
      </form>
      <p className="live-map-feedback" id="live-map-feedback" role="status">{feedback}</p>
    </div>
  </aside>;
}
