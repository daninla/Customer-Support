import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const apiAddress = process.env.API_ADDRESS ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // The proxy keeps the API on the same origin as the page, so the session cookie just works.
  server: { port: 5173, proxy: { '/api': apiAddress } },
  build: {
    rolldownOptions: {
      output: {
        // React changes rarely, so browsers can keep it cached across releases of our code.
        codeSplitting: {
          groups: [
            {
              // One chunk, so Zod is configured before any other chunk builds a schema with it.
              name: 'validation',
              test: /node_modules[\\/]zod[\\/]|configure-validation/,
            },
            {
              name: 'react',
              // pnpm repeats peer dependencies in folder names, so only the last folder counts.
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test-setup.ts'],
  },
});
