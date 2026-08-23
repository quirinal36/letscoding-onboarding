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
        codeSplitting: {
          minSize: 20_000,
          groups: [
            {
              name: 'three-runtime',
              test: /node_modules[\\/](?:three|@react-three)/,
              priority: 3,
              maxSize: 480_000,
              includeDependenciesRecursively: false,
            },
            {
              name: 'react-runtime',
              test: /node_modules[\\/](?:react|react-dom|zustand)/,
              priority: 2,
              maxSize: 300_000,
              includeDependenciesRecursively: false,
            },
            {
              name: 'vendor',
              test: /node_modules/,
              priority: 1,
              maxSize: 450_000,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
  },
});
