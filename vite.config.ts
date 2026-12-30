import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  base: '/Squedify/',
  plugins: [react(), {
    name: 'squedify-offline-shell',
    enforce: 'post',
    generateBundle(_, bundle) {
      const files = [...Object.keys(bundle), 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-32.png', 'apple-touch-icon.png'];
      const template = readFileSync('public/sw.js', 'utf8');
      const revision = createHash('sha256').update(template).update(JSON.stringify(files)).digest('hex').slice(0, 16);
      const worker = template.replace('__BUILD_ID__', revision)
        .replace('/*BUILD_ASSETS*/[]', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker });
    },
  }],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 400,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') && !id.includes('react-router')) return 'react-vendor';
            if (id.includes('react-router')) return 'react-router';
            if (id.includes('zustand')) return 'zustand';
            if (id.includes('sonner')) return 'sonner';
            if (id.includes('@radix-ui')) return 'radix-ui';
            if (id.includes('date-fns')) return 'date-fns';
            if (id.includes('lucide-react')) return 'lucide';
            if (id.includes('clsx') || id.includes('tailwind-merge') || id.includes('class-variance-authority')) return 'ui-utils';
          }
        },
      },
    },
  },
});
