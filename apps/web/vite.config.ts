import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// The website. The learner app is a separate build (apps/mobile) served from ./app/ next to it.
export default defineConfig({
  base: './',
  resolve: { alias: { '@app': fileURLToPath(new URL('../../packages/app/src', import.meta.url)) }, dedupe: ['react', 'react-dom'] },
  plugins: [react()],
  define: { 'import.meta.env.VITE_MOBILE_URL': JSON.stringify(process.env.VITE_MOBILE_URL ?? '') },
});
