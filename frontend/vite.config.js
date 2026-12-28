import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const port = 1453;

export default defineConfig({
  plugins: [react()],
  server: {
    port,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
  preview: { port, strictPort: true },
});
