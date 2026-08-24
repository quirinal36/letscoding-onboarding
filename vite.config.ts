import react from '@vitejs/plugin-react';
import { sites } from '@openai/sites-vite-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), sites()],
  build: {
    target: 'es2022',
    sourcemap: true,
    rolldownOptions: {
      preserveEntrySignatures: 'allow-extension',
      input: {
        app: 'index.html',
        worker: 'src/sites-worker.ts',
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'worker' ? 'server/index.js' : 'assets/[name]-[hash].js',
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
});
