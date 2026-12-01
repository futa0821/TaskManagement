import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // ポートは 5173 に固定する。使用中なら、別ポートへ移らずエラーで止まる(strictPort)。
    port: 5173,
    strictPort: true,
    proxy: {
      // フロント(5173)から /api に来た通信を、バックエンド(8080)へ中継する。
      // ブラウザには「同じオリジンへの通信」に見えるので、CORS の問題が起きない。
      '/api': 'http://localhost:8080',
    },
  },
})
