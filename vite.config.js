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
    // The logo is small enough to inline, so the deploy stays three text files.
    assetsInlineLimit: 200 * 1024
  }
})
