import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Builds into docs/ because GitHub Pages serves this repo from that folder.
// base: './' keeps asset paths relative, so the site works from a subfolder too.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    // Keep images as separate files: inlined base64 cannot be cached and it
    // rides inside the JavaScript that has to parse before anything paints.
    assetsInlineLimit: 4096
  }
})
