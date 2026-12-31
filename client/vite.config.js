import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function normalizeAdSensePublisherId(raw) {
  const match = String(raw || '').trim().match(/^(?:ca-)?(pub-\d{16})$/);
  return match ? `ca-${match[1]}` : '';
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const publisherId = normalizeAdSensePublisherId(
    env.ADSENSE_PUBLISHER_ID ||
      env.VITE_ADSENSE_PUBLISHER_ID ||
      process.env.ADSENSE_PUBLISHER_ID ||
      process.env.VITE_ADSENSE_PUBLISHER_ID
  );

  return {
    envPrefix: ['VITE_', 'ADSENSE_'],
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'adsense-verification-meta',
        transformIndexHtml() {
          if (!publisherId) return [];
          return [
            {
              tag: 'meta',
              attrs: {
                name: 'google-adsense-account',
                content: publisherId,
              },
              injectTo: 'head',
            },
          ];
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            icons: ['lucide-react'],
            http: ['axios'],
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: process.env.VITE_API_TARGET || 'http://localhost:5000',
          changeOrigin: true,
        },
        '/jobs.rss': {
          target: process.env.VITE_API_TARGET || 'http://localhost:5000',
          changeOrigin: true,
        },
        '/sitemap.xml': {
          target: process.env.VITE_API_TARGET || 'http://localhost:5000',
          changeOrigin: true,
        },
        '/ads.txt': {
          target: process.env.VITE_API_TARGET || 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  };
});
