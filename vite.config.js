import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the built game works from any folder or host.
  base: './',
  server: { port: 5173, strictPort: true },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1500 },
});
