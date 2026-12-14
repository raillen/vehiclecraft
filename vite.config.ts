import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  server: { port: 3020, host: '127.0.0.1', strictPort: true },
  preview: { port: 3020, host: '127.0.0.1' },
  build: { outDir: 'dist', sourcemap: true },
});
