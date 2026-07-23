import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serves this repo at /um9/, not the domain root; every other
  // build target (local dev, the combined Render server) serves it at '/'.
  base: process.env.GH_PAGES === 'true' ? '/um9/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
      },
    },
  },
  build: {
    outDir: 'dist',
  },
});
