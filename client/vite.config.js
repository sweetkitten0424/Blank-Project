import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config with proxy to backend API on localhost:4000
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000'
    }
  }
});