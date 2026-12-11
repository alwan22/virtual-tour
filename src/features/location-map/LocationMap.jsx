import { CloseIcon } from '../../shared/ModalDialog.jsx';
import { safeContentUrl } from '../../shared/modal-session.mjs';

export function LocationMap({ engine, onClose }) {
  const config = engine.ATLAS_TOUR_CONFIG || {};
  const embed = safeContentUrl(config.mapUrl, engine.document.baseURI);
  const direct = safeContentUrl(config.directMapUrl, engine.document.baseURI) || 'https://www.google.com/maps/search/?api=1&query=ATLAS+ARCADIA+LEDUG';
  return <>
    <button className="ql-map-close" type="button" autoFocus aria-label="Tutup peta lokasi" onClick={onClose}><CloseIcon /></button>
    {embed ? <iframe className="ql-location-map" title="Peta lokasi Atlas Arcadia" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen src={embed} />
      : <p className="ql-explore-note">Gunakan tombol Google Maps untuk melihat lokasi.</p>}
    <div className="ql-map-footer"><p className="ql-map-address"><strong>Atlas Arcadia Ledug</strong><br />Jl. Senopati No. 22 Dukuhwaluh, Kec. Kembaran, Kab. Banyumas, Jawa Tengah</p>
      <div className="ql-map-actions"><a className="ql-download-btn" href={direct} target="_blank" rel="noopener noreferrer">Buka di Google Maps ↗</a></div>
    </div>
  </>;
}
