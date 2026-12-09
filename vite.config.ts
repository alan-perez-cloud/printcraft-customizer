import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  build: {
    // Navegadores antiguos (p. ej. Smart TV): el CSS compilado no usa sintaxis moderna
    cssTarget: ['chrome61', 'safari12'],
  },
})
