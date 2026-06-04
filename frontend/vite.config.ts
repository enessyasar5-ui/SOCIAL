import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Cloudflare tüneli rastgele bir *.trycloudflare.com host'u gönderir; Vite varsayılan
    // olarak bilinmeyen host'ları reddeder. true = host kontrolünü kapat (test için).
    allowedHosts: true,
    // Her şey tek origin'den (5173) geçsin ki tek tünel yetsin: /api ve /ws → backend 8080.
    // Origin başlığını localhost'a sabitliyoruz: tarayıcı tünel domaini (örn. *.trycloudflare.com)
    // gönderince backend CORS'u "Invalid CORS request" (403) ile reddediyordu. Proxy bunu
    // izinli bir origin'e çevirince hangi tünel/host olursa olsun çalışır (backend'e dokunmadan).
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader('origin', 'http://localhost:8080');
          });
        },
      },
      '/ws': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        ws: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader('origin', 'http://localhost:8080');
          });
          proxy.on('proxyReqWs', (proxyReq) => {
            proxyReq.setHeader('origin', 'http://localhost:8080');
          });
        },
      },
    },
  },
})
