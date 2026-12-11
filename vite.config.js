import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tourEnginePlugin } from './build/tour-engine.mjs';

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react(), tourEnginePlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
