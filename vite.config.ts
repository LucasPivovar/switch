import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const nintendoProxy = {
  '/api/nintendo': {
    target: 'https://searching.nintendo-europe.com',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/nintendo/, '/pt/select'),
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: nintendoProxy,
  },
  preview: {
    proxy: nintendoProxy,
  },
});
