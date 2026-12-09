import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LegacyTourFrame } from './LegacyTourFrame.jsx';
import './shell.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <main className="tour-shell" aria-label="Virtual tour Atlas Arcadia">
      <LegacyTourFrame />
    </main>
  </StrictMode>,
);
