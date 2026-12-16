import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // Ensures relative asset paths for GitHub Pages deployment
  server: {
    port: 5173,
    host: true
  }
});
