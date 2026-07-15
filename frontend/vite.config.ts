/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    // happy-dom rather than jsdom: jsdom ships its own AbortController/AbortSignal
    // classes that fail Node's native undici `instanceof` brand-check once RTK
    // Query's fetchBaseQuery builds a real `Request` with that signal attached,
    // crashing every query. happy-dom doesn't hit that cross-realm mismatch.
    environment: 'happy-dom',
    setupFiles: './src/test/setup.ts',
    unstubGlobals: true,
  },
});
