import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Builds into docs/ because GitHub Pages serves this repo from that folder.
// base: './' keeps asset paths relative, so the site works from a subfolder too.
export default defineConfig(({ mode }) => {
  // A build without the Supabase keys still works and looks identical, but it
  // is the demo site: the form writes to the visitor's browser and the
  // dashboard never asks anyone to sign in. Say so loudly instead of shipping
  // it by accident.
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
    console.warn(
      '\n  VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing: this build is the DEMO site.\n' +
        '  Copy .env.example to .env.local and fill it in, or set the variables on the host.\n'
    )
  }

  return {
    plugins: [react()],
    base: './',
    build: {
      outDir: 'docs',
      emptyOutDir: true,
      // Keep images as separate files: inlined base64 cannot be cached and it
      // rides inside the JavaScript that has to parse before anything paints.
      assetsInlineLimit: 4096
    }
  }
})
