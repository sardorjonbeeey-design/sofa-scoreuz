import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 100_000, rolldownOptions: { output: { codeSplitting: false } } },
});
