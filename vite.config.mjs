import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));

// Two pages: the shop (/) and the staff dashboard (/admin). The Express server serves the built files from dist/.
export default defineConfig({
  root: 'client',
  publicDir: 'public',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsDir: 'static',
    rollupOptions: {
      input: { main: resolve(root, 'client/index.html'), admin: resolve(root, 'client/admin/index.html') },
    },
  },
  server: { proxy: { '/api': 'http://localhost:3000', '/pay': 'http://localhost:3000' } },
});
