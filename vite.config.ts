import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 3000,
    open: true,
  },
  build: {
    target: 'es2022',
    /**
     * No source maps in the published build.
     *
     * They were 2.4 MB of `dist` and they publish the unminified source —
     * every comment in this repository — to anyone who opens devtools. Vite
     * still serves maps in `dev`, which is where they are actually used: this
     * option only governs `vite build`.
     */
    sourcemap: false,
    rollupOptions: {
      output: {
        // Keep the heavy animation libraries in their own chunk so first paint
        // is not blocked by code the landing view may not need yet.
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/node_modules[\\/](gsap|framer-motion|motion|lenis)[\\/]/.test(id)) {
            return 'animation';
          }
          if (/node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/.test(id)) {
            return 'react';
          }
          return;
        },
      },
    },
  },
});
