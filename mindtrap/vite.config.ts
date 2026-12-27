import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 800, rolldownOptions: { output: { codeSplitting: false } } },
});
