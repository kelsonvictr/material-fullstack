import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// No desenvolvimento, tudo que começa com /api é repassado para a API local,
// sem o /api no caminho: /api/produtos vira http://localhost:8080/produtos
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (caminho) => caminho.replace(/^\/api/, ''),
      },
    },
  },
})
