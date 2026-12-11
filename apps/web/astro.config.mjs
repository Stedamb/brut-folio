import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';
import { cacheVercel } from '@astrojs/vercel/cache';
import { sectionPath } from './src/lib/i18n.ts';

// Dev port follows WEB_URL (set by the root scripts), 4321 otherwise.
const webPort = Number(new URL(process.env.WEB_URL ?? 'http://localhost:4321').port) || 4321;

// https://astro.build/config
export default defineConfig({
  // Every page is rendered on demand from Payload content.
  output: 'server',
  adapter: vercel(),
  // Route cache on Vercel's CDN, tagged per entity and purged on publish.
  cache: { provider: cacheVercel() },
  // Italian at the root, English under /en.
  i18n: {
    defaultLocale: 'it',
    locales: ['it', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  // The old photo addresses move permanently to the photo section (the slugs are unchanged). The old page files are
  // deleted because a real page would win over a redirect. English entries are explicit: the redirects ignore i18n.
  redirects: {
    '/portfolio': { status: 301, destination: sectionPath('projects', 'it') },
    '/en/portfolio': { status: 301, destination: sectionPath('projects', 'en') },
    '/projects/[slug]': { status: 301, destination: sectionPath('projects', 'it', '[slug]') },
    '/en/projects/[slug]': { status: 301, destination: sectionPath('projects', 'en', '[slug]') },
  },
  server: { port: webPort },
  vite: {
    plugins: [tailwindcss()],
  },
});
