import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { SERVICES } from './api/_lib/services.js'

const pageNames = [
  'index',
  'about',
  'services',
  'contact',
  'tools',
  'services/pms',
  'services/aif',
  'services/mutual-funds',
  'founder',
  'meghna',
  'services/goal-planning',
  'services/dsc',
  'success',
  'insights',
  'blog',
  'admin',
  'privacy',
  'terms',
  '404',
  ...SERVICES.map(s => `services/${s.slug}`),
]

export default defineConfig({
  base: '/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        pageNames.map(name => [name, `${name}.html`])
      ),
      output: {
        assetFileNames: 'assets/[name]-[hash][extname]',
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
      },
    },
    outDir: 'dist',
    emptyOutDir: false,
    assetsDir: 'assets',
    sourcemap: true,
    target: 'es2022',
  },
  server: {
    open: true,
  },
})