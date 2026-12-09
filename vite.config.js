import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { legacyTourPlugin } from './build/legacy-tour.mjs';

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react(), legacyTourPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
