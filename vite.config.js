import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Set SITE_URL when building for a public address, for example
//   SITE_URL=https://example.github.io/ npm run build
// Shared links then show a preview image, and the page gets a content security policy.
const site = process.env.SITE_URL?.replace(/\/?$/, '/')
// The browser refuses scripts, styles, connections and forms from anywhere but this site.
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'"
const share = { name: 'share-preview', transformIndexHtml: html => site ? { html: html.replace(/.*claude:search.*\n/, ''), tags: [
  { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
  { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' } },
  { tag: 'link', attrs: { rel: 'canonical', href: site } },
  ...[['og:url', site], ['og:image', site + 'share.png']].map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
  { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
] } : [] }

export default defineConfig({ base: './', assetsInclude: ['**/*.bin'], plugins: [react(), share] })
