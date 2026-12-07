import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@music-ian/core': path.resolve(__dirname, '../src/index.js')
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
