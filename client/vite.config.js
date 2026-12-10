import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En développement, Vite (port 5173) redirige /api et /uploads vers le serveur Node (port 4000).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Autorise les adresses de partage temporaires (Cloudflare Tunnel) pour ouvrir l'app sur le téléphone
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/api': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
    },
  },
});
