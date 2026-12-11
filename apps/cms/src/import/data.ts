// The content the import brings over, copied once from the owner's other sites so this repo
// does not depend on their code. Only the media files are read from those repos at run time,
// relative to the media root (see run.ts).

export type WebsiteSource = {
  slug: string
  title: string
  // Path of the cover image under the media root.
  cover: string
  kind: 'client' | 'personal' | 'side'
  // Free text such as "2024–2026". The date the site is ordered by is derived from it.
  period: string
  url: string
  repository: string
  stack: string[]
  summary: string
  challenge: string
  approach: { title: string; body: string }[]
  outcome: string
}

// Case studies from stedamb.dev (portfolio/src/data/projects.ts). They are written in English
// and stored in the default `it` locale, so both languages show them until translated.
export const WEBSITES: WebsiteSource[] = [
  {
    slug: 'big-bench-app',
    title: 'Big Bench App',
    cover: 'portfolio/src/assets/bigbenchapp.webp',
    kind: 'side',
    period: '2026',
    url: 'https://big-bench-app.vercel.app',
    repository: 'https://github.com/Stedamb/big-bench-app',
    stack: ['React', 'TypeScript', 'Vite', 'Supabase', 'TanStack Query', 'Leaflet', 'Capacitor'],
    summary:
      'Map, passport and guestbook for the 450+ Big Benches across Italy and Europe. React, Supabase and a Capacitor Android app.',
    challenge:
      'The Big Benches (Panchine Giganti) are oversized benches built across Italy and Europe, and their fans collect visits like stamps. The only data was a community GeoJSON file with names and coordinates buried in HTML strings, and the colors of each bench existed only in the pixels of its map marker. The goal was a map where you can find every bench, log the ones you visited and share the trip with others, on the web and on Android.',
    approach: [
      {
        title: 'From a GeoJSON file to a real database',
        body:
          'A Node.js migration script parsed the HTML in each feature to get clean names and numbers, mapped Italian provinces to their regions, removed duplicates and read the pixels of the original marker icons with jimp to recover each bench’s colors. Everything landed in Supabase Postgres, with Row Level Security on every table.',
      },
      {
        title: 'A map that stays fast with 500+ markers',
        body:
          'Leaflet with custom two-color SVG markers that match the real bench, marker clustering and viewport-based rendering. TanStack Query caches the database results, so moving around the map doesn’t refetch them.',
      },
      {
        title: 'Google reviews without a big API bill',
        body:
          'Reviews are fetched on demand by a Supabase Edge Function and cached in Postgres for 30 days (stale-while-revalidate). Place IDs are resolved once through the free IDs-only search, a refresh-slot claim stops cache stampedes, and benches with no match are cached too, so they aren’t looked up again.',
      },
      {
        title: 'One codebase for the web and Android',
        body:
          'A React Native (Expo) port was built first as a proof of concept, then set aside: Capacitor wraps the same web frontend, so every feature ships to the app on the next sync. Google sign-in, which Google blocks inside a WebView, goes through the system browser and comes back through a deep link with a PKCE code exchange.',
      },
    ],
    outcome:
      'Live on the web with 450+ official benches and 70+ under construction, sign-in with Google, a visited-benches passport, a guestbook with multi-photo posts and an Android build. Next on the roadmap: moderation roles enforced by RLS, a CI pipeline with RLS policy tests, and client-side image compression before upload.',
  },
  {
    slug: 'brut-folio',
    title: 'Brut-folio',
    cover: 'portfolio/src/assets/brutfolio.webp',
    kind: 'personal',
    period: '2024–2026',
    url: 'https://brut-folio.vercel.app',
    repository: 'https://github.com/Stedamb/brut-folio',
    stack: ['Astro', 'Payload CMS', 'Next.js', 'Postgres', 'WebGL', 'Vercel Blob', 'Playwright'],
    summary:
      'Photography portfolio on Payload CMS, with live preview, scheduled publishing, an MCP endpoint and an ASCII Berlin skyline drawn by a WebGL shader.',
    challenge:
      'A photography portfolio that is also a worked example of a modern headless CMS for a small editorial site. The editor needs drafts, versions, scheduling, two languages and a live preview; the public site has to stay fast and cached, and still show a change the moment it is published.',
    approach: [
      {
        title: 'Two apps, one monorepo',
        body:
          'A pnpm monorepo: Payload 3 on Next.js 16 for the admin, the REST API and the MCP endpoint, with Postgres (PGlite locally, Neon in production) and media on Vercel Blob; and a plain Astro site with no UI framework for the public pages. A shared package holds what both need, such as the signed live-preview token.',
      },
      {
        title: 'Cached on the CDN, purged by tag',
        body:
          'Every page is server-rendered and cached on Vercel’s CDN with cache tags. When content is published, a CMS hook works out which tags changed (old and new state together) and purges just those, so unpublishing or moving a photo refreshes every page that showed it. Drafts and autosaves never purge.',
      },
      {
        title: 'Live preview without admin cookies',
        body:
          'The admin shows the real page next to the form and re-renders it from the unsaved state as you type, in the language you are editing. The preview iframe carries a token signed for exactly that document and locale, so the public site never needs the editor’s session.',
      },
      {
        title: 'A public demo that can’t break anything',
        body:
          'Anyone can sign in to the admin with a read-only demo account and try live preview: a demo-guard plugin turns Save and Publish into a notice, silently rejects autosave and hides users, submissions and API keys. An MCP endpoint lets Claude Code read content and draft changes, with per-tool permissions on each API key.',
      },
      {
        title: 'An ASCII Berlin that follows the weather',
        body:
          'The hero is a Berlin skyline drawn by WebGL fragment shaders in two passes: the scene, then a print pass that picks a glyph for each cell by its measured ink. The real weather in Berlin, cached on the CDN for 15 minutes, brings clouds, rain, snow or fog; birds and planes cross the sky, and a few easter eggs hide in it. It caps at 30 fps and pauses off-screen.',
      },
    ],
    outcome:
      'Live, with the admin open to the public demo. Italian and English, a contact form built with Payload’s form builder, scheduled publishing through a Vercel Schedule, and integration and Playwright end-to-end tests. A Lab section is ready for the next experiments.',
  },
  {
    slug: 'anima-noire',
    title: 'AnimaNoire',
    cover: 'portfolio/src/assets/animanoire.webp',
    kind: 'client',
    period: '2024–2026',
    url: 'https://anima-noire.vercel.app',
    repository: 'https://github.com/Stedamb/animanoire',
    stack: ['Astro', 'React', 'Sanity', 'Tailwind CSS', 'Motion', 'Embla Carousel'],
    summary:
      'Website for a tattoo studio in Rimini: artists, gallery and merch, with content the studio edits itself in Sanity. Built with Astro.',
    challenge:
      'A tattoo studio sells with images: each artist has a style, and clients pick the artist before the date. The studio needed a site that shows every artist’s portfolio, and a way to add new work and new artists on its own, without asking a developer.',
    approach: [
      {
        title: 'The studio edits, the site follows',
        body:
          'Content lives in Sanity, with a Studio in the same repository: artists, artworks, techniques and merch are document types the studio fills in. The site reads them with typed GROQ helpers at build time, and every artist gets their own page generated from the CMS.',
      },
      {
        title: 'Static and quick',
        body:
          'Astro’s static output, with React only in the islands that need it: the carousels, the gallery grid with its lightbox and the mobile menu. Images come from Sanity’s image pipeline at the size each slot needs.',
      },
      {
        title: 'A loader with the studio’s mark',
        body:
          'On the first visit of a session the logo draws its outline, then fills in. The loader closes when its animations have actually finished instead of after a fixed delay, and an inline script removes it before the first paint once it has been seen.',
      },
      {
        title: 'Scripts that survive client navigation',
        body:
          'The site uses Astro’s client router, which runs each script once per session. Every script registers its listeners once, does its work on each page load and cleans up before the next swap: the pattern that fixed a black screen when coming back to the home page.',
      },
    ],
    outcome:
      'Live, with the studio managing artists and works in Sanity Studio. Started in 2024 on Sanity’s Astro template and moved in 2026 to Astro 7, Tailwind 4 and Sanity Studio 6, with the vector logo, the new loader and a CI check on every pull request.',
  },
  {
    slug: 'da-lenin-barber-shop',
    title: 'Da Lenin Barber Shop',
    cover: 'portfolio/src/assets/daleninbarbershop.webp',
    kind: 'client',
    period: '2022',
    url: 'https://www.daleninbarbershop.it',
    repository: 'https://github.com/Stedamb/DaLeninBarberShop',
    stack: ['Astro', 'React', 'Tailwind CSS', 'Vercel'],
    summary:
      'Website for a barber shop in Rimini: prices, opening hours, gallery and a one-tap call button. Built with Astro.',
    challenge:
      'A local barber shop needed a site that answers the questions customers actually have (how much, when it’s open, where it is) and turns a visit into a phone call. Most visitors arrive on a phone, from a Google search, so the page has to load fast on mobile data and rank for the shop’s name and town.',
    approach: [
      {
        title: 'A call button that follows you',
        body:
          'On mobile the call button on the hero turns into a floating “slide to call” pill once the page scrolls: drag the knob or tap it. Desktop keeps the plain button in the hero.',
      },
      {
        title: 'Fast on a phone',
        body:
          'The page is prerendered, the logo (the LCP element) loads eagerly with a srcset, gallery images are responsive and lazy, fonts above the fold are preloaded and the Google Maps embed waits until it’s near the viewport. The hero video ships as H.264 MP4 with a poster and plays inline on iOS.',
      },
      {
        title: 'Found by the people nearby',
        body:
          'Italian language and locale, a title and description with the shop’s name and town, the address visible on the page, BarberShop structured data and a sitemap.',
      },
      {
        title: 'A loader with the shop’s logo',
        body:
          'On the first visit the logo draws itself as an outline, then fills in. Returning visitors skip it: an inline script checks before the first paint, so it never flashes.',
      },
    ],
    outcome:
      'Live at daleninbarbershop.it. It started in 2022 as a hand-written HTML page, was rebuilt on Astro in 2025 and moved to Astro 7 in 2026, when the mobile call pill, the loader and the SEO and performance work were added.',
  },
  {
    slug: 'video-portfolio',
    title: 'Video Portfolio',
    cover: 'portfolio/src/assets/video-journal.webp',
    kind: 'personal',
    period: '2024',
    url: 'https://video-journal.vercel.app',
    repository: 'https://github.com/Stedamb/videomaker-portfolio',
    stack: ['Astro', 'React', 'Tailwind CSS', 'TypeScript', 'View Transitions'],
    summary:
      'A video journal of travels and videomaking experiments, with page transitions that morph each video into its page. Built with Astro.',
    challenge:
      'A home for my own travel and videomaking work. Video is the heaviest thing a page can load, and a grid of autoplaying clips can easily jump around, stutter and feel slow. The site had to put the videos first and still feel instant.',
    approach: [
      {
        title: 'Transitions that keep you in place',
        body:
          'Astro’s client router with View Transitions: a tile in the grid morphs into the video on its project page, and the rest of the page fades with a blur. Everything respects prefers-reduced-motion.',
      },
      {
        title: 'No layout shift',
        body:
          'Every video sits in a fixed-size box with a skeleton placeholder, so the page never jumps while media loads.',
      },
      {
        title: 'Light where it counts',
        body:
          'Static output with one page per video, generated at build time from a data file. Fonts are self-hosted Latin subsets (about 35 KB in total), preloaded, with size-matched fallbacks. React only runs in the islands that need it: the player controls, the grid and a custom cursor that reacts to videos and links.',
      },
    ],
    outcome:
      'Live, and adding a video takes one file and one entry in the data list. Started in 2024 and moved to Astro 7, React 19 and Tailwind 4 in 2026.',
  },
  {
    slug: 'smartplants',
    title: 'SmartPlants',
    cover: 'portfolio/src/assets/smartplants.webp',
    kind: 'side',
    period: '2023–2026',
    url: 'https://smart-plants.vercel.app',
    repository: 'https://github.com/Stedamb/smartplants',
    stack: ['ESP8266', 'C++', 'PlatformIO', 'React', 'TypeScript', 'Supabase', 'Tailwind CSS'],
    summary:
      'DIY plant care with an ESP8266: it reads the soil, waters the plant and reports to a live dashboard. React, Supabase and C++ firmware.',
    challenge:
      'A plant that waters itself, and a page that shows how it is doing from anywhere. The hard part is the edge: a small board on home WiFi that must keep the plant alive when the network drops, and must not become a way into the database.',
    approach: [
      {
        title: 'The board decides when to water',
        body:
          'The ESP8266 firmware reads the soil every second, shows the level on three LEDs and pulses the pump below the dry threshold (1 second on, 5 off, so the water soaks in). Watering never waits for the network: without WiFi it keeps the last thresholds it received.',
      },
      {
        title: 'One endpoint, one token',
        body:
          'Every 30 seconds the board posts a reading to a Supabase Edge Function, and the reply carries the thresholds and any “water now” command. The board authenticates with its own token, stored only as a hash, which can post its readings and collect its commands and nothing else. It never holds a Supabase key.',
      },
      {
        title: 'Public readings, private controls',
        body:
          'The dashboard updates in real time and shows the last 24 hours on a chart. Anyone can watch the plant; watering and thresholds need the owner’s login, enforced by Row Level Security in Postgres.',
      },
      {
        title: 'Works on a fresh clone',
        body:
          'The dashboard reads from a data source interface with a Supabase and a simulated implementation, so it runs without a board or a .env, and a demo page shows it with simulated data. The status logic and the sync code have unit tests.',
      },
    ],
    outcome:
      'Live, with a landing page in three languages, the dashboard and the simulated demo. It began in 2023 as a landing page for the hardware and gained the live dashboard, the Edge Function and the firmware in 2026. Not there yet: notifications and more than one owner.',
  },
  {
    slug: 'portfolio',
    title: 'Portfolio',
    cover: 'portfolio/src/assets/portfolio.webp',
    kind: 'personal',
    period: '2025–2026',
    url: 'https://www.stedamb.dev',
    repository: 'https://github.com/Stedamb/portfolio',
    stack: ['Astro', 'TypeScript', 'Tailwind CSS', 'Resend', 'Lenis', 'Vercel'],
    summary:
      'This site: liquid-glass UI over a hero video, case studies and a contact form, with every page prerendered and no client framework. Built with Astro.',
    challenge:
      'A portfolio is the one project every visitor sees first, so it has to show the craft it talks about: a site with some character (a video hero, glass surfaces that bend the page) that still loads at once on a phone, reads well to search engines and language models, and asks for consent before tracking anyone.',
    approach: [
      {
        title: 'Liquid glass, where the browser allows it',
        body:
          'The navbar, the buttons, the cookie banner and its dialog share one glass surface. In Chromium a small script gives each of them an SVG displacement filter, sized to the element, that bends the page at the rim; other browsers keep a plain CSS blur. Persisted elements keep their filter in step across page changes.',
      },
      {
        title: 'Prerendered, with no client framework',
        body:
          'Every page is static; the only function is the contact endpoint. Components are .astro, the Lucide icons render at build time, and interactivity is a few small scripts that run on each page load of Astro’s client router. CSS is inlined and the fonts have fallbacks with measured metrics, so the swap moves nothing.',
      },
      {
        title: 'Consent that comes first',
        body:
          'The cookie banner is text on the first paint, shown by an inline script, with Reject and Accept given the same weight. Google Tag Manager loads only after Accept; withdrawing consent clears the analytics cookies and reloads the page, since a tag manager can’t be unloaded.',
      },
      {
        title: 'Written for search engines and language models',
        body:
          'Each page builds its meta tags and one JSON-LD graph (WebSite, Person, ProfilePage, breadcrumbs) from its props. Every case study is generated from a data file and gets its own Open Graph image, and an llms.txt sums up the site for language models.',
      },
      {
        title: 'A form that works without JavaScript',
        body:
          'The contact form is a plain HTML form that posts to a serverless function and sends mail through Resend. With JavaScript it validates inline and answers with a toast; the server checks the same limits, escapes the HTML and drops bots with a honeypot.',
      },
    ],
    outcome:
      'Live at stedamb.dev, scoring 100 in all four Lighthouse categories on mobile and desktop, with a 0.8s LCP on throttled mobile and no layout shift. Started in January 2025 and rebuilt through 2026 on Astro 7 and Tailwind 4, with the case studies, the glass UI and the consent flow.',
  },
]

export type LetturaSource = { slug: string; title: string; author: string; url: string }

// Essays by other writers, as drafts with an empty note: the note is Stefano's to write.
// Both were copied into AstroBlog and credit these sources.
export const LETTURE: LetturaSource[] = [
  { slug: 'life-is-short', title: 'Life Is Short', author: 'Paul Graham', url: 'http://www.paulgraham.com/vb.html' },
  // AstroBlog's 40-questions.md credits Steph Ango (stephanango.com, repository kepano/40-questions)
  // and links its first post, the yearly list, at this address.
  { slug: '40-questions', title: '40 questions', author: 'Steph Ango', url: 'http://stephanango.com/40-questions' },
]

// Where the media lives, relative to the media root (a folder holding the sibling repos).
export const VIDEOS_DIR = 'videomaker-portfolio/public/videos'
export const POST_FILE = 'AstroBlog/src/content/post/su-meditazioni.md'
