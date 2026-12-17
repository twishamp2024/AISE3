import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative links, so the built game works at any address, such as /AISE3/.
  base: './',
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // Three.js and the Rapier WASM bundle are large by nature. They sit in the
    // lazily loaded game chunk, so the title screen never waits for them.
    chunkSizeWarningLimit: 3500,
  },
  test: { include: ['tests/**/*.test.ts'], setupFiles: ['tests/setup.ts'] },
});
