import { useState } from 'react';
import { ModalDialog } from '../shared/ModalDialog.jsx';
import { LocationMap } from '../features/location-map/LocationMap.jsx';
import { BrochureGallery } from '../features/brochure/BrochureGallery.jsx';
import { safeContentUrl } from '../shared/modal-session.mjs';
import { SidebarIcon } from '../shared/icons.jsx';

function VideoPreview({ url, placeholder }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return <p className="ql-explore-note">Video preview belum tersedia.</p>;
  return <><video className="ql-preview-video" controls playsInline preload="metadata" aria-label="Video Preview Atlas Arcadia" src={url} onError={() => setFailed(true)} />
    {placeholder && <p className="ql-explore-note">Preview sementara. Video resmi menyusul.</p>}</>;
}

const labels = { map: 'Map Lokasi', brochure: 'E-Brosur', contacts: 'Hubungi Marketing', video: 'Video Preview' };
export function ExploreModal({ engine, kind, onClose }) {
  const config = engine.ATLAS_TOUR_CONFIG || {};
  const close = () => engine.document.getElementById('ql-explore-dialog')?.close();
  const pages = (config.brochurePages || []).map(page => ({ url: safeContentUrl(page.url, engine.document.baseURI), label: page.label || 'Halaman brosur' })).filter(page => page.url);
  const brochure = safeContentUrl(config.brochureUrl, engine.document.baseURI);
  const preview = safeContentUrl(config.videoUrl, engine.document.baseURI);
  const contacts = (config.marketingContacts || []).map(contact => ({ ...contact, normalized: String(contact.number || '').replace(/\D/g, '').replace(/^0/, '62') })).filter(contact => /^62\d{8,13}$/.test(contact.normalized));
  const open = Boolean(kind && kind !== 'promo');
  return <ModalDialog engine={engine} open={open} onClose={() => { if (open) onClose(); }} closeOnBackdrop={kind === 'map'}
    id="ql-explore-dialog" className={'ql-modal-card' + (kind === 'map' ? ' has-location-map' : kind === 'brochure' ? ' has-brochure-gallery' : '')}
    aria-label={labels[kind] || 'Informasi Atlas Arcadia'}>
    <header className="ql-modal-header"><div className="ql-modal-title-group"><h2 className="ql-modal-title" id="ql-explore-title">{labels[kind]}</h2></div>
      <button className="ql-modal-close" type="button" onClick={close}>Tutup</button></header>
    <div className="ql-modal-body">
      {kind === 'map' && <LocationMap engine={engine} onClose={close} />}
      {kind === 'brochure' && <>
        {pages.length ? <BrochureGallery engine={engine} pages={pages} onClose={close} /> : <p className="ql-explore-note">E-Brosur belum tersedia.</p>}
        {brochure && <a className="ql-download-btn" href={brochure} target="_blank" rel="noopener noreferrer">Buka brosur digital</a>}
      </>}
      {kind === 'contacts' && <><p className="ql-contact-pitch">Jadwalkan kunjungan privat atau konsultasikan ketersediaan unit bersama konsultan Atlas Arcadia.</p>
        <div className="ql-contact-links">{contacts.map(contact => <a key={contact.normalized} className="ql-contact-link" href={'https://wa.me/' + contact.normalized} target="_blank" rel="noopener noreferrer" aria-label={'WhatsApp ' + contact.name + ' ' + contact.number}>
          <span className="ql-contact-info"><strong className="ql-contact-name">{contact.name || 'Marketing'}</strong><span className="ql-contact-number">{contact.number}</span></span><SidebarIcon name="arrowUpRight" className="ql-contact-icon" /></a>)}</div></>}
      {kind === 'video' && <VideoPreview url={preview} placeholder={config.videoIsPlaceholder} />}
    </div>
  </ModalDialog>;
}
