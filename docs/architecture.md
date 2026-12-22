# Architecture

How the pieces of this repo fit together, and why they are built the way they are. For setup and deployment, see the [README](../README.md).

## The parts

```mermaid
flowchart LR
  visitor([Visitor]) --> web
  editor([Editor]) --> cms
  mcp([MCP client]) -->|/api/mcp| cms
  web["apps/web<br/>Astro, server-rendered"] -->|REST reads, preview merge, form submit| cms
  cms["apps/cms<br/>Payload 3 on Next 16"] -->|POST /api/revalidate: purge tags| web
  cms -.->|live-preview iframe| web
  cms --> db[(Postgres)]
  cms --> blob[(Vercel Blob)]
  cron([Vercel Schedule, every 15 min]) -->|/api/payload-jobs/run| cms
```

| Path | Role |
| --- | --- |
| `apps/cms` | Payload: admin UI, REST/GraphQL API, MCP endpoint, jobs, migrations, seed. The only thing that talks to the database and the media store. |
| `apps/web` | The public site. Astro with `output: 'server'` and the Vercel adapter, no UI framework. Reads published content from the CMS over REST. |
| `packages/shared` | Code both apps must agree on: cache-tag names and the live-preview token (HMAC-SHA256 via Web Crypto, so it runs in Node and at the edge). |
| `scripts/` | Local tooling: the PGlite server, the dev orchestrator, the env loader and the migration check. |

The two apps deploy as two Vercel projects from the same repo and only know each other through `CMS_URL` and `WEB_URL`.

## Content model

- **Five content kinds**, each with drafts, autosave, versions, scheduled publish, live preview and a required `sortDate` (the date lists and the homepage feed are ordered by). They share one config helper (`apps/cms/src/collections/archive.ts`):
  - **Photo series** (slug `projects`, kept so history, MCP keys and scheduled jobs stay valid): title, client, role, period (`date`), credits, and `items`, an ordered list of photo and video blocks that reference media by id. The first item is the cover.
  - **Videos** (slug `video-entries`): a `source` radio, `upload` (a file from the Video files collection) or `embed` (a YouTube or Vimeo link plus a poster). The selected source is authoritative: a hook clears the other side on every save.
  - **Websites**: case studies with a live link, optional repository, cover, period, kind, stack and challenge, approach and outcome text.
  - **Posts**: the owner's own writing. One language per post (`language`), not localized, with a Lexical body limited to the nodes the site can render.
  - **Letture**: another writer's essay: author, link to the original and the owner's localized note. The original text is never stored.
- **Images** and **Video files** (slug `videos`): upload collections. Images get responsive sizes from 640 to 2560 px wide, and videos can carry a WebM and an MP4 file plus a poster. Files live in a public Vercel Blob store and their URLs point straight at the Blob CDN (`disablePayloadAccessControl`), since media is readable by anyone anyway.
- **Profile** (a global, with drafts): name, role, bio, portrait, homepage hero, client marquee and contact details.
- **Forms** and **form submissions**, from `@payloadcms/plugin-form-builder`: the contact form's fields are content too.
- **Localization**: Italian is the default and English falls back to it. The site serves Italian at `/` and English at `/en`.

## Roles and the demo guard

Four roles, assigned only by the seed (`context.assignRole`). No API path can set or change a role, the first-user registration included.

| Role | Who | Can |
| --- | --- | --- |
| `owner` | the site owner | everything |
| `demo` | the public demo login | open everything, edit fields, use live preview, save nothing |
| `preview` | an API-key user for `apps/web` | read drafts, for live preview |
| `submitter` | an API-key user for `apps/web` | create form submissions, read the contact rate counter |

The demo must be able to explore the whole admin, so hiding buttons would not be enough: any write has to fail on the server. `apps/cms/src/plugins/demo-guard` does this in three layers:

1. **Collection and global hooks.** A `beforeOperation` hook on every collection and global rejects create, update, delete and upload operations from `demo` and `preview`, with a friendly message. The plugin is registered last (`order: 100`), so it also wraps the collections other plugins add: forms, submissions, MCP keys and jobs. The demo keeps `update` access on content, because without it Payload renders fields read-only and live preview has nothing to send.
2. **The proxy** (`apps/cms/src/proxy.ts`, Next 16's renamed middleware). Payload writes admin preferences straight to the database without hooks, so the proxy bounds them before they reach Payload: an allow-list of keys, 16 KB per value, per-document keys acknowledged but not stored, and GraphQL bodies parsed so the decoded query is checked for preference mutations. It matches the decoded path, because Payload routes on the decoded path and an encoded one would otherwise get past it.
3. **The admin UI.** Save and Publish show a "demo mode" notice instead of an error, autosave fails silently, the schedule button is visible but disabled, and a banner explains what the account is. This is presentation only; layers 1 and 2 are what enforce it.

Document locking is off everywhere (`lockDocuments: false`), since a lock row is itself a write and the shared demo login would lock documents for everyone.

The integration tests in `apps/cms/tests/int/demo-guard.int.spec.ts` act as the demo user against projects, globals, versions, uploads, the jobs queue, users and preferences. They also cover GraphQL with escaped mutation names and encoded paths, and check that the owner is unaffected. One test checks that every collection in the config has a preference entry, so a new collection cannot be left out of the allow-list silently.

## Rendering and caching

Every page is server-rendered on request and cached on Vercel's CDN through Astro's route cache (`cacheVercel()`), for up to 3 hours plus 60 seconds stale-while-revalidate. The page files load the content and call `cachePage` (`src/lib/cache.ts`); the views only render. Astro only lets pages change the response, and a nested component that awaits data runs after the response has started streaming, so cache headers set there are lost. Each response declares tags (`packages/shared/src/cache-tags.ts`):

| Page | Tags |
| --- | --- |
| Home | `feed`, `layout`, `locale:<l>`, the doc tag of each feed item, plus media |
| A section list | `list:<collection>`, `layout`, `locale:<l>`, plus media |
| A detail page | `<collection>:<id>`, `layout`, `locale:<l>`, plus media |
| Info | not cached: the contact form carries a fresh signed timestamp |

**Purge on publish.** CMS hooks (`apps/cms/src/hooks/purge.ts`) compute which tags a change affects and call `POST /api/revalidate` on the site (bearer `REVALIDATE_SECRET`), which deletes them with `dangerouslyDeleteByTag`. The tag set is the union of the previous and the new published state, so unpublishing, or moving a photo from one series to another refreshes every page that showed it. Draft saves and autosaves never purge, because visitors never see drafts. The call runs under `waitUntil` with a timeout, so a slow site never slows down a save. The 3-hour `maxAge` is only a safety net for a lost purge.

## Homepage feed

Below the hero, the homepage lists the newest published items of all five kinds. `apps/web/src/lib/feed.ts` asks each collection for its newest `FEED_SIZE` items in parallel, merges them by `sortDate` and keeps the newest `FEED_SIZE`. Nothing is stored: there is no feed collection. Every publish purges the `feed` tag, so a new item shows up on the next load. Letture items link to the original essay. `ContentSection.astro` draws each item as a large cover with a bordered card over its edge, on alternating sides; an item without a cover shows the card alone. The whole cover is clickable through an empty overlay link that is out of the tab order and hidden from screen readers, so the card link stays the only one; each "discover more" link is told apart by the item title, read after it. Cover videos are named after the item. Only the first cover loads eagerly (a video's poster is preloaded from the head).

## Motion

One flat button under the hero pauses and resumes the skyline, the marquee and the cover videos together (`apps/web/src/scripts/motion.ts`). The choice is stored in `localStorage` (`motion`); without one, `prefers-reduced-motion` means paused. The state is written to `<html data-motion>` by an inline script before first paint, and drives the CSS. While paused, `lazy-video.ts` starts nothing on scroll, the skyline draws still frames, and every video cover offers its own play button. The first-visit splash is pure CSS, lasts 0.55 s and is skipped for reduced motion.

## Type and accessibility

The root font size is a percentage of the reader's browser setting (100% on phones, 112.5%, that is 18px, from 768px), with smaller heading sizes on phones. Each page has one `h1`: the site name (visually hidden) on the homepage, the title bar on section pages, the entry title on post, video and website pages. Navbar and footer are not headings; `.type-h*` classes give plain text a heading size.

## Homepage hero

The hero is an ASCII skyline drawn by WebGL fragment shaders (`apps/web/src/scripts/ascii-hero.ts`): a Berlin skyline with the Brandenburger Tor and its Quadriga, the Berliner Dom, the Fernsehturm and two Plattenbau slabs. On portrait screens (narrower than about 1.1:1) only the Fernsehturm stands, centred. It renders in two passes: a scene pass samples each 6 px character cell 2×2 into a small texture, and a print pass raises the contrast and picks a glyph by darkness from a ramp of symbols the page sorts by their measured ink, or an edge glyph (`| / - _ \`) where a cell straddles a boundary, in the site's own colours (`--text` on `--background`, #090909 on #f5f5f5). The sky itself stays paper.

It is always day: the time doesn't change the scene, only Berlin's weather does. The sun stands in a fixed place, high between the Tor and the Dom; on narrow screens it shrinks and moves in from the edge so it shows whole, beside the Fernsehturm. The weather comes from `/api/berlin-weather`, which reads Open-Meteo's current conditions (including the temperature) and is cached on the CDN for 15 minutes, so visitors never call Open-Meteo themselves. Its WMO code and cloud cover become clouds (even overcast leaves gaps of open sky), rain, snow (which also settles on the ground and roofs), fog that fades the skyline into the paper, or a thunderstorm's flashes; the wind drives the clouds and slants the rain. The page refetches every 15 minutes and eases between readings. If the endpoint fails, the sky stays calm. Add `?weather=<WMO code>` to the homepage URL to preview a weather, for example `?weather=73` for snow. A monospace caption in the top right corner prints Berlin's time, the weather as a small ASCII icon (`-O-` clear, `~~~` overcast, `===` fog, `~//` rain, `~**` snow, `~/\/` storm) and the temperature (`skyCaption` in `apps/web/src/lib/berlin-sky.ts`).

Things cross the sky. A flock of birds in a loose V passes every 46 seconds, with a straggler, and two far ones drift higher up (not in rain, snow or thick fog). The birds are typed rather than shaded, in the print pass: a near one is three cells that flap `\v/`, `-v-`, `_v_` and now and then glide `~v~`, a far one a single `v`. Two airliners cross on their own schedules, at their own heights, drawing contrails that widen and break up behind them. Three easter eggs hide in it: a UFO, typed like the birds (a dome, a hull whose lights chase, and a dish), hops across and hovers with a tractor beam down: once four seconds after the page opens, then now and then in place of the second plane, and whenever you type `ufo`; clicking the sun makes it smile for a few seconds; and typing `berlin` anywhere on the page (or the Konami code, ↑↑↓↓←→←→BA) sets off fireworks over the skyline. The cursor nudges the light. It draws at most 30 frames a second, even on 120 Hz screens (ASCII moves a cell at a time, so more frames would only cost GPU). It pauses off-screen and in hidden tabs, and draws still frames while motion is paused (see Motion below). The hero photo or video picked in the Profile is the fallback when WebGL is unavailable; hidden, it never loads.

## Lab

`/lab` (and `/en/lab`) lists experiments from `apps/web/src/lib/lab.ts`, newest first, each with a still, a description and a link; the menu links to it. Each experiment is a standalone page under `/lab/`.

It is empty for now and says so. Berlin 3D, the first experiment (Berlin in coloured ASCII in three.js), was retired: `/lab/berlin-3d`, `/lab/diorama` and `/lab/walk` redirect to `/lab`, and three.js is no longer a dependency.

## Live preview

The admin's preview pane is an iframe of a real site page, so the preview is the actual Astro output, not an approximation.

1. When the admin opens a document, the CMS builds the iframe URL `WEB_URL/preview/<collection>/<id>?locale=..&token=..`. The token is signed with `PREVIEW_SECRET` for exactly that document and locale, and it lives as long as an admin session (2 hours by default).
2. `apps/web/src/pages/preview/[...target].astro` verifies the token before reading anything. It never touches admin cookies.
3. As the editor types, `PreviewBridge` posts the unsaved form state to the preview route. The site forwards it to Payload with the preview API key and `X-Payload-HTTP-Method-Override: GET`, so Payload merges it into the draft and populates relationships as it would for a saved draft.
4. The returned HTML is morphed into the iframe with Idiomorph, and the page scripts (motion control, gallery, cursor, lazy video, hero video, marquee) re-run. Each script is idempotent and tracks bound elements in a `WeakSet`, because a morph can strip data attributes.

Nothing is saved, which is why live preview works for the demo account too. Preview responses are never cached.

## Scheduled publishing

Projects and the profile use Payload's `versions.drafts.schedulePublish`. A scheduled publish is a job in the Payload jobs queue. On Vercel, a Vercel Schedule in `apps/cms/vercel.json` calls `/api/payload-jobs/run` every 15 minutes, authenticated with `CRON_SECRET`. On Hobby the run has up to 15 minutes of jitter, so a scheduled publish lands within about 30 minutes of the chosen time, and the admin says so. The admin shows this note inside the schedule dialog. Payload has no slot there, so `ScheduleNote.tsx` finds the dialog by its class name. Locally, Payload's `jobs.autoRun` polls every minute instead. A scheduled publish goes through the same hooks, so it purges the cache like a manual one.

## Contact form

The form is defined in the CMS and rendered by the site. Submissions go through an Astro Action (`apps/web/src/actions`), so the browser never talks to Payload. `apps/web/src/lib/form-guard.ts` checks, in order:

- a honeypot field;
- a signed render timestamp: submitted at least 3 seconds and at most 24 hours after the form was rendered;
- the field rules (required, length, e-mail shape);
- a rate limit of 5 submissions per 10 minutes per client IP. The IP comes from Astro's `clientAddress`, never from request headers, and is stored only as a salted HMAC. The site asks the CMS for a count through `GET /api/contact-rate`, which only the `submitter` role can call and which returns only a number.

Submissions are visible to the owner only. There is no e-mail notification yet.

## MCP

`@payloadcms/plugin-mcp` serves MCP at `/api/mcp`. API keys live in a collection that only the owner can see or manage, and the endpoint accepts only keys that belong to an owner. Tools: find, create and update for photo series, videos, websites, posts and letture; find and update for images, video files and the profile. Delete is not offered, and media is uploaded in the admin, because MCP tools cannot carry a file. Tools run with the key owner's access rules and go through the same hooks, so an MCP publish purges the cache like any other. The tool descriptions ask the client to save drafts, but the plugin publishes when `draft` is left out, so this is a convention, not a guarantee.

## Environments and secrets

- `scripts/load-env.mjs` loads `.env`, or `.env.example` on a fresh local clone, so `pnpm dev` works with no setup. On Vercel it never reads `.env.example`, so a missing secret fails the build instead of silently using a public default.
- The seed refuses to run against a remote database while any password, API key or `PAYLOAD_SECRET` still has its `.env.example` value.
- Locally the database is PGlite, a WASM build of Postgres served over the Postgres wire protocol (`scripts/dev-db.mjs`), so the CMS runs the same `@payloadcms/db-postgres` adapter as in production. Schema changes are committed migrations, applied by every `cms` build.
- Both Vercel projects run their functions in `fra1` (Frankfurt), next to the Neon database in `eu-central-1`, so database queries stay in one region.
- The CMS sets `serverURL` from `CMS_URL` and only accepts cookie-authenticated requests (the admin) from that origin and the deployment's own URL (`csrf`). The site uses API keys, which the check does not cover.
- Every variable is listed in the README.

## Tests

| Suite | Where | What it covers |
| --- | --- | --- |
| Integration (Vitest) | `apps/cms/tests/int` | Payload against real Postgres in its own schema: roles, the demo guard, purge tag sets (per collection), the four new kinds, live-preview tokens, scheduled publish, MCP access, contact-form endpoints, the seed guard |
| Unit (Vitest) | `apps/web/tests`, `packages/shared` | mappers, i18n, cache tags, the form guard, preview routing, idempotent page scripts, the preview token |
| End to end (Playwright) | `apps/cms/tests/e2e` | the whole stack on spare ports with a throwaway database: the demo cannot save, live preview shows unsaved edits while the public page does not change, an owner publish reaches the site, the one-command setup serves the seeded pages |

`pnpm --filter cms record:demo` re-records the walkthrough video in `docs/media/`.

## Known limits

- The contact rate limit is a count followed by a create, so a burst of simultaneous submissions can exceed it.
- Account lockout is off so that nobody can lock the public demo login. Brute-force protection is a Vercel Firewall rate-limit rule, which the README asks the owner to add.
- The MCP "drafts only" rule is a tool-description convention (see MCP above).
- There is no CI workflow yet; the suites run locally.
- `@astrojs/vercel` does not list Node 26 yet, so the site's functions run on Node 24 while the build and the CMS use 26.
- The schedule note relies on Payload's internal `.schedule-publish__scheduler` class; if an update renames it, the note disappears and nothing else breaks.
- Vercel Schedules are in beta. On Hobby a team gets 5,000 runs a month, and the 15-minute job uses about 3,000.
- Hobby's Blob allowance (1 GB stored, 10 GB transfer a month) is small for video.
