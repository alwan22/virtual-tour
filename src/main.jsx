import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LegacyTourFrame } from './tour/LegacyTourFrame.jsx';
import './app/shell.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <main className="tour-shell" aria-label="Virtual tour Atlas Arcadia">
      <LegacyTourFrame />
    </main>
  </StrictMode>,
);
