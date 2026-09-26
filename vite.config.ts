import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import {
  buildSitemap,
  buildStructuredData,
  serializeStructuredData,
} from './src/lib/structuredData.ts'

/**
 * Writes the JSON-LD into index.html and emits sitemap.xml, both from
 * src/data/site.ts, both dated by the build. Nothing to keep in step by hand.
 */
function seo(): Plugin {
  // Google's Rich Results Test flags a bare date in dateModified; it wants a
  // full datetime with a zone. The sitemap's lastmod is fine with the date.
  const builtAt = new Date().toISOString().replace(/\.\d{3}Z$/, '+00:00')
  const built = builtAt.slice(0, 10)

  return {
    name: 'seo',
    transformIndexHtml() {
      return [
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          children: serializeStructuredData(buildStructuredData(builtAt)),
          injectTo: 'head',
        },
      ]
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: buildSitemap(built),
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), seo()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
