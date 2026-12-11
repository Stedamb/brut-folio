---
title: Life Portfolio - Plan
type: feat
date: 2026-12-11
topic: life-portfolio
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Life Portfolio - Plan

## Goal Capsule

- **Objective:** Everything Stefano makes and writes (photos, videos, websites, writing, and the essays they love) lives in one personal archive at brut-folio. Each kind has its own section of equal weight, and the homepage shows what is new across all of them. Stefano can keep the archive up to date from the admin with the same tools that projects have today.
- **Means:** five Payload collections behind one shared editing and cache-purge pattern, rendered by per-kind Astro sections and a merged homepage feed (KTD1, KTD3, KTD5).
- **Product authority:** Stefano (repo owner). The Product Contract is settled. The Planning Contract owns the how-level choices.
- **Execution profile:** Deep, phased (Phase A: CMS foundations, Phase B: public site, Phase C: content, tests and docs). Migrations touch production data on Neon, so U2 is built migration-check-first. Phase A reaches production as its own merge, and Phase B merges only after the cms deploy and its migrations have succeeded, so the web app never queries collections or fields the live CMS lacks.
- **Stop conditions:** stop and ask if keeping the `projects` slug turns out to block a requirement, if a migration would drop rows or change the value of any existing column (filling the new `sortDate` column is expected), or if the click-to-load embed cannot work inside live preview.
- **Who finishes:** `ce-work` implements and verifies with unit and integration tests, and writes the end-to-end tests. Stefano runs the end-to-end suite and checks pages in the browser, runs the import against production, gives each of the 14 video drafts a title and a real date and publishes them, writes the notes for the two Letture drafts and publishes them, uploads posters for embedded videos, and corrects the backfilled dates of existing photo series.
- **Open blockers:** none.

---

## Product Contract

**Product Contract preservation:** restructured, no scope change. R2 now names the post exception that R7 and R12 already imply. Outstanding Questions resolved by planning moved into Key Technical Decisions. AE4 now states the new website's date, since the feed orders by date. AE5's second clause now describes the source choice deciding which side is kept, because the admin can never hold both (KTD9).

### Summary

brut-folio becomes a personal archive with five sections: photo series, videos, websites, posts and Letture (credited links to other writers' essays). The homepage keeps the Berlin hero, with a feed of the newest items of every kind below it. Every kind gets the editing features projects have now: drafts, scheduling, live preview, Italian and English, the read-only demo and MCP. Stefano's real work moves in from the older sites.

### Problem Frame

Stefano's work is spread across five repositories and sites. Photos are on brut-folio, videos on videomaker-portfolio, website case studies on stedamb.dev, and writing in AstroBlog and journal. Only brut-folio has a CMS. The others are hard-coded data files, so adding a trip video or a note means editing code in a different repo each time. Nothing shows the whole picture in one place.

brut-folio was built to show off Payload skills, and its docs still say so (`docs/plans/2026-11-09-1656-feat-payload-cms-photography-portfolio-plan.md`, `docs/architecture.md`). It only models photo projects, and it describes its owner as a photographer. The admin features that make it a good showcase are the reason to grow brut-folio rather than any of the other sites.

Much of the material in the older repos is not Stefano's:

- Four AstroBlog posts are leftovers from the Slate template.
- "Life Is Short" is Paul Graham's essay, and "40 questions" is another writer's list.
- The three journal posts are placeholder text.
- The videomaker titles, descriptions and YouTube links are template text. Only the video files themselves are real.

### Actors

- A1. Owner: Stefano. They add, edit and publish everything, in the admin or through MCP.
- A2. Visitor: anyone browsing the site, in Italian or English. A recruiter is one kind of visitor and gets no special treatment.
- A3. Demo visitor: someone using the public read-only admin login.
- A4. AI assistant: an MCP client acting with the owner's API key.

### Key Decisions

- **The archive is for Stefano first, with visitors second.** Content is chosen because it is his, not because it impresses, and the Payload showcase lives on through the admin demo. Governs R11, R26. (session-settled: user-directed — chosen over tuning it for recruiters and clients, for returning followers, or an equal mix.)
- **Each kind of work is its own collection.** Governs R1, R4–R8. (session-settled: user-directed — chosen over one Works collection with a type field and over a single collection for everything, so each kind has its own fields and admin screen.)
- **A section for each kind, plus a mixed feed on the homepage.** Governs R9, R10. (session-settled: user-approved — chosen over sections only and over one filterable timeline.)
- **All five sections carry equal weight.** None is a secondary or "coming soon" area. Governs R11.
- **Videos are uploaded files or YouTube/Vimeo embeds.** Short clips and loops are uploaded, and long videos are embedded so they stay off paid storage. Governs R5. (session-settled: user-approved — chosen over uploads only and over embeds only.)
- **Only Stefano's own work is republished, and other writers' work is linked with credit.** Governs R8, R21–R23. (session-settled: user-directed — chosen over importing only his own work with no favourites, and over treating the flagged posts as his.)
- **Credited favourites get their own Letture section.** Governs R8, R9. (session-settled: user-approved — chosen over marking blog posts as recommendations and over a list on the Info page.)
- **A post appears in both languages in the language it was written in, with a language tag.** Governs R12. (session-settled: user-approved — chosen over showing it only in its own language and over machine translation.)
- **Imported videos arrive as drafts that Stefano names.** Governs R20. (session-settled: user-approved — chosen over supplying the details now and over skipping the videos.)
- **The homepage feed is ordered by date, which replaces the hand-picked featured selection.** Governs R3, R10. (session-settled: user-approved — confirmed in the scoping summary.)
- **brut-folio becomes the home of the website case studies, and stedamb.dev keeps its own copy for now.** Governs R19. (session-settled: user-approved — confirmed in the scoping summary. Keeping the two in sync is out of scope.)

### Requirements

**Content kinds**

- R1. The admin has five content collections: Photo series, Videos, Websites, Posts and Letture.
- R2. Every kind supports the editing features projects have today: drafts with autosave, version history, scheduled publishing, live preview, and Italian and English text with English falling back to Italian. Post text is the exception: per R7 a post holds one language.
- R3. Every item has a real date that orders it in lists and in the feed. A kind may also show a period, such as "2023–2026".
- R4. A photo series keeps everything a project has today: title, client, role, credits, description, and an ordered gallery of photos and clips with captions. Existing projects become photo series with no loss of content.
- R5. A video is either an uploaded file or a YouTube/Vimeo link, never both. It has a title, date, optional place, and description. Uploaded files keep today's support for a poster and a WebM version.
- R6. A website has a title, a link to the live site, an optional repository link, a cover image, a period, a kind (client, personal or side project), the stack, and case-study text covering the challenge, the approach and the outcome.
- R7. A post is Stefano's own long-form writing with formatting and images. It records the language it was written in.
- R8. A Letture entry has a title, the author, a link to the original, and a short note from Stefano on why it matters. It never holds the original's full text.

**Public site**

- R9. Each kind has a section in both languages: `/foto`, `/video`, `/siti`, `/blog`, `/letture` in Italian, and `/en/photos`, `/en/videos`, `/en/websites`, `/en/blog`, `/en/reading` in English. Photo series, videos, websites and posts each have a list page and a detail page. Letture is a list whose entries open the original source.
- R10. The homepage keeps the Berlin ASCII hero. Below it, a feed shows the newest published items of all five kinds, newest first. Each item is labelled with its kind and links to its page (or, for Letture, to the source).
- R11. The navigation presents all five sections with equal prominence, alongside Lab and Info.
- R12. A post shows in both language versions of the site, in its original language, with a small tag (IT or EN) wherever the reader's language differs from the post's.
- R13. The old addresses `/portfolio`, `/projects/<slug>` and their `/en` versions redirect permanently to the matching photo section pages.
- R14. Lab, Info, the language switch and the contact form keep working as they do now.
- R15. An embedded YouTube or Vimeo video plays on the video's page without the visitor leaving the site.

**Admin, publishing and integrations**

- R16. The demo account can open, edit and live-preview every new kind, and nothing it does is ever saved.
- R17. The MCP endpoint offers find, create and update for every kind, never delete, and asks clients to save drafts. Its descriptions match the personal-archive purpose.
- R18. Publishing, unpublishing or deleting an item refreshes only the pages that show it: its own page, its section list, and the homepage feed. Draft saves refresh nothing.

**Import**

- R19. The seven website case studies from stedamb.dev (`../portfolio/src/data/projects.ts`) become published Websites, with their cover images.
- R20. The 14 video files from `../videomaker-portfolio/public/videos` become unpublished draft Videos titled after their filenames. None of the template titles, descriptions or YouTube links are copied.
- R21. "Su Meditazioni" from `../AstroBlog/src/content/post/su-meditazioni.md` becomes an Italian post.
- R22. "Life Is Short" (Paul Graham) and "40 questions" become Letture entries, credited to their authors and linking to the originals.
- R23. Nothing else from AstroBlog or journal is imported.

**Reframing and upkeep**

- R24. The profile, admin descriptions and MCP descriptions describe a personal archive, not a photographer.
- R25. The local seed creates sample content for all five kinds, so a fresh clone shows every section.
- R26. The README and `docs/architecture.md` describe the archive's new purpose and its five kinds, and the earlier plan's "showcase Payload skills" framing is marked as superseded.

### Acceptance Examples

- AE1. **Covers R12.** **Given** an Italian-only post, **when** a visitor opens it at `/en/blog/<slug>`, **then** they see the Italian text with an IT tag, and the English blog list shows the same post with the same tag.
- AE2. **Covers R13.** **Given** a bookmark to `/projects/<slug>`, **when** a visitor opens it, **then** they land permanently on that series in `/foto`.
- AE3. **Covers R16.** **Given** the demo account editing a video, **when** they change the title and press Save, **then** a notice says nothing was saved, and live preview still showed the new title while they typed.
- AE4. **Covers R10, R18.** **Given** Stefano publishes a new website dated later than everything already in the feed, **when** a visitor reloads the homepage, **then** the website appears at the top of the feed, and pages that don't show it are not refreshed.
- AE5. **Covers R5, R15.** **Given** a video saved with a YouTube link and no file, **when** a visitor opens its page, **then** the video plays in place. **Given** a video with an uploaded file, **when** Stefano switches its source to embed, enters a link and saves, **then** the file is detached and only the link is kept.
- AE6. **Covers R20.** **Given** the import has run, **when** Stefano opens Videos in the admin, **then** he sees 14 drafts named after their files, and none of them shows on the public site.

### Success Criteria

- Stefano can add any of the five kinds from the admin without touching code, and see it live after publishing.
- A visitor landing on the homepage can tell within one screen that the site holds photos, videos, websites, writing and reads.

### Scope Boundaries

**Deferred for later**

- Site search, RSS, comments and a newsletter.
- Tags or topics shared across kinds.
- A visual redesign beyond what the new sections and the feed need.
- Machine translation of posts.
- Keeping stedamb.dev and brut-folio's website case studies in sync, or retiring stedamb.dev's copy.
- External video hosting such as Mux or Cloudflare Stream.

**Outside this work**

- The four Slate-template posts in AstroBlog and the three journal posts.
- Template metadata from videomaker-portfolio (titles, descriptions, YouTube links).
- Changes to the source repositories themselves. They are read, not modified.

**Considered and not built**

- Renaming the `projects` table, versions and enums to a new slug: KTD1 keeps the slug and gets the same visible result without hand-written rename SQL. Revisit only if the internal name starts leaking into something visitors see.
- A cookie banner: the click-to-load facade (KTD8) means no third-party request happens before the visitor asks for the video. Revisit if analytics or any always-on third-party script is added.
- A migration test harness in CI: U2's migration check runs locally against seeded data. Revisit if data-moving migrations become frequent.

#### Deferred to Follow-Up Work

- Removing the unused `featured` field from photo series once the feed has run for a while.
- Pagination on section lists, once a section passes a few dozen items.
- Italian translations of the imported website case studies.

### Dependencies / Assumptions

- Media stays in the current Vercel Blob store, which allows 1 GB on Hobby (`docs/architecture.md`). The video import adds about 174 MB, and long videos are expected to be embedded rather than uploaded.
- The Videos section has no published items at launch until Stefano names, dates and publishes the imported drafts, and Letture has none until he writes the two notes. Both sections stay in the navigation and show an empty state meanwhile (U6).
- cms and web deploy as separate Vercel projects, and the cms build migrates Neon before it goes live. Phase A must be live before Phase B merges (Goal Capsule, Execution profile).
- The domain move to `portfolio.stedamb.dev` discussed separately is independent of this work.

### Sources / Research

- Today's content model: `apps/cms/src/collections/Projects.ts`, `apps/cms/src/collections/Videos.ts`, `apps/cms/src/globals/Profile.ts`, `apps/cms/src/payload.config.ts`.
- Cache tags and purge: `apps/cms/src/hooks/purge.ts`, `apps/web/src/lib/cache.ts`, `packages/shared/src/cache-tags.ts`.
- The demo guard applies to every collection and global present when it runs (`apps/cms/src/plugins/demo-guard/index.ts`), so new collections inherit it if they are registered before it.
- MCP tools and descriptions: `apps/cms/src/plugins/mcp.ts`.
- Routes and locales: `apps/web/src/pages/`, `apps/web/src/lib/i18n.ts` (Italian at the root, English under `/en`).
- Earlier product decisions, now partly superseded: `docs/plans/2026-11-09-1656-feat-payload-cms-photography-portfolio-plan.md`.
- Import sources: `../portfolio/src/data/projects.ts` (7 case studies, written in English), `../videomaker-portfolio/public/videos` (14 mp4 files, 174 MB), `../AstroBlog/src/content/post/`.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Photo series keep the `projects` slug; only labels, admin copy and public routes change.** Renaming the slug would reach the version tables (`_projects_v*`), status enums, the MCP key columns `projects_find/create/update`, pending scheduled-publish jobs that store `relationTo: 'projects'`, and the demo-guard preference allow-list, all through hand-written SQL that nothing tests today. Keeping it preserves R4's "no loss of content" for free. Labels become "Serie fotografiche" / "Photo series". Implements R1, R4. (session-settled: user-approved — chosen over a slug rename with migration SQL: confirmed in the plan scoping summary.)
- KTD2. **The new Videos content collection uses slug `video-entries` with the label "Videos" and explicit GraphQL names; the upload collection `videos` is relabelled "Video files".** `videos` is taken by the upload collection, and renaming it touches about ten places across both apps. Explicit `graphQL.singularName`/`pluralName` avoids the `Video` type clash already hit once (`docs/process.md`). Other new slugs: `websites`, `posts`, `letture`, each also given explicit GraphQL names. Implements R1, R5. (session-settled: user-approved — confirmed in the plan scoping summary.)
- KTD3. **Cache tags become per collection.** Document tags take the shape `<collection>:<id>`, each section list gets `list:<collection>`, and a single `feed` tag replaces `featured`. The `media:<collection>:<id>` tag already follows this shape. The purge hooks become one factory parameterised by collection and a tag builder, with the captured-published-doc map keyed by collection and id. Existing `project:<id>` tags are replaced, not aliased: every page is re-rendered on the first deploy anyway. Implements R18.
- KTD4. **Every collection has a `sortDate` (date) required on publish, plus an optional free-text `period` for display.** Collections with drafts get no NOT NULL column (Payload disables it for drafts), so the requirement is field validation. Photo series keep their existing free-text `date` field as the period. A migration backfills `sortDate` on existing projects from their `created_at`, and on every version row from its parent project's `created_at`, so all versions of a series agree. Implements R3.
- KTD5. **The homepage feed is assembled in the web app.** It requests the newest `FEED_SIZE` published items from each of the five collections in parallel, sorted by `-sortDate`, merges them and keeps the newest `FEED_SIZE`. No feed collection or denormalised index is stored. The page carries the `feed` tag plus the tags of the items it shows. `FEED_SIZE` is a named constant, starting at 12. Implements R10.
- KTD6. **Posts store one language.** A post's title, body and excerpt are not localized, and a required `language` select (`it`/`en`) records the original. The web app adds the language tag when the page locale differs. Implements R2, R7, R12. (session-settled: user-approved — confirmed in the plan scoping summary.)
- KTD7. **Post bodies are rendered to HTML in the web app with `convertLexicalToHTML` from `@payloadcms/richtext-lexical/html`, plus a custom upload converter that reuses the site's image mapper and srcset.** It needs no DOM shim. The Posts body uses its own `lexicalEditor` limited to paragraph, heading, list, quote, link, horizontal rule and uploads of `images`, so no node reaches the renderer without a converter. Internal links resolve through `internalDocToHref` built on `sectionPath` (KTD11), external links go through the existing `safeUrl` rule, and images contribute their media tags to the page. The web app gains a `@payloadcms/richtext-lexical` dependency from the catalog. Implements R7.
- KTD8. **Embeds use a click-to-load facade.** The page shows a poster stored in the CMS, and only on click inserts an iframe to `www.youtube-nocookie.com/embed/<id>` or `player.vimeo.com/video/<id>?dnt=1`. Even the privacy hosts store data and expose the visitor's IP on load, and the site has no consent mechanism. The iframe `src` is built from a validated id parsed in the mapper, never from the raw URL. An embedded video requires a poster. The facade script is idempotent under live-preview morphs (the WeakSet pattern in `apps/web/src/scripts/gallery.ts`). Implements R5, R15. (session-settled: user-approved — confirmed in the plan scoping summary.)
- KTD9. **A video's source is a required `source` radio (`upload` / `embed`), and it is authoritative.** `admin.condition` shows the matching fields. A `beforeValidate` hook clears the side `source` does not select on every save, including autosaves and API writes, because the admin form still submits hidden fields. Validation requires the selected side on publish (drafts keep `drafts.validate: false`). So a video can never hold both. Implements R5, AE5.
- KTD10. **Redirects live in `apps/web/astro.config.mjs` `redirects`, with explicit `/en` entries.** The Vercel adapter turns them into edge routes, so no function runs. The old page files are deleted, because real pages take precedence over configured redirects. Photo series keep their slugs, so `/projects/<slug>` maps to `/foto/<slug>` one to one. Implements R13.
- KTD11. **Section paths come from one table in `apps/web/src/lib/i18n.ts`** that maps each kind to its Italian and English segment (`foto`↔`photos`, `video`↔`videos`, `siti`↔`websites`, `blog`↔`blog`, `letture`↔`reading`). Links, the language switch and the redirects all read it. Implements R9, R14.
- KTD12. **Import is a Payload script under `apps/cms/src/import/`, run with `payload run`, idempotent by slug and stored filename.** It mirrors the seed's skip-if-exists pattern (`apps/cms/src/seed/index.ts`). The seven case studies are copied once into a data file in the repo, with their cover file paths, rather than loading the sibling repo's TypeScript. Media files are read from sibling repos through a configurable root path. The script uses an owner-authenticated local API and never runs against a remote database without an explicit flag, like `assertNoExampleSecrets`. Against a remote database it also requires `WEB_URL` and `REVALIDATE_SECRET`, and it ends with one awaited purge of the four new list tags and `feed` before exiting, because the hooks' `waitUntil` purges do not complete outside Vercel. English case-study text is written to the default `it` locale, so both languages show it until translated. Implements R19–R23.
- KTD13. **MCP registers all five collections with find/create/update and no delete.** Each description keeps the "always pass `draft: true`" hint, because the plugin does not enforce drafts. New tool columns on `payload_mcp_api_keys` come from the generated migration. Implements R17.

### High-Level Technical Design

Content kinds, their public sections and what a publish purges:

```mermaid
flowchart TB
  subgraph CMS[cms: Payload]
    P[projects<br/>label: Photo series]
    V[video-entries<br/>label: Videos]
    W[websites]
    PO[posts]
    L[letture]
    VF[videos<br/>label: Video files<br/>uploads]
    I[images<br/>uploads]
    H[purge hook factory<br/>per collection]
  end
  subgraph WEB[web: Astro]
    F[/ and /en<br/>hero + feed/]
    SP[/foto · /en/photos/]
    SV[/video · /en/videos/]
    SW[/siti · /en/websites/]
    SB[/blog · /en/blog/]
    SL[/letture · /en/reading/]
    RV[/api/revalidate/]
  end
  P & V & W & PO & L --> H
  H -->|"collection:id, list:collection, feed"| RV
  RV --> F & SP & SV & SW & SB & SL
  V -. upload source .-> VF
  P & W & PO -. media .-> I
```

How the homepage feed is built:

```mermaid
flowchart TB
  A[home page request] --> B[5 parallel queries<br/>published, sort -sortDate, limit FEED_SIZE]
  B --> C[map each to a feed item<br/>kind, title, date, href, cover, tags]
  C --> D[merge, sort by sortDate desc, take FEED_SIZE]
  D --> E[cachePage with feed tag + item tags + media tags]
```

A video's source rule:

```mermaid
flowchart TB
  S{source} -->|upload| U[file required on publish<br/>embed URL cleared]
  S -->|embed| E[URL must parse to a YouTube or Vimeo id<br/>poster required<br/>file cleared]
```

### Assumptions

- Payload 3.93's `convertLexicalToHTML` and upload converter API match what the installed package exposes (verified in `node_modules`, see the framework research).
- The `payload_jobs` rows for scheduled publishes keep working because the `projects` slug does not change.

---

## Implementation Units

Phase A builds the CMS foundations, Phase B the public site, Phase C the content, tests and docs.

```mermaid
flowchart TB
  U1 --> U2 --> U3
  U3 --> U5
  U4 --> U6
  U5 --> U6 --> U7
  U3 --> U8
  U7 --> U9
  U8 --> U9
```

### U1. Per-collection cache tags and purge hooks

- **Goal:** Purging works for any content collection without id collisions.
- **Requirements:** R18; KTD3.
- **Dependencies:** none.
- **Files:**
  - `packages/shared/src/cache-tags.ts`, `packages/shared/tests/cache-tags.test.ts`
  - `apps/cms/src/hooks/purge.ts`, `apps/cms/src/collections/Projects.ts`, `apps/cms/tests/int/purge.int.spec.ts`
  - `apps/web/src/lib/cache.ts`, `apps/web/tests/revalidate.test.ts`
- **Approach:**
  1. Add `docTag(collection, id)`, `listTag(collection)` and `FEED_TAG` to shared, and remove `projectTag`, `PORTFOLIO_TAG` and `FEATURED_TAG`.
  2. Turn the projects hooks into a factory taking the collection slug and returning capture/change/delete hooks. The captured-doc map is keyed by `collection:id`.
  3. A publish, unpublish or delete purges the doc tag, the list tag and the feed tag. Draft saves purge nothing, as today.
  4. Update `pageTags` in web to the new tag shapes and wire projects to the factory.
- **Patterns to follow:** `mediaTag` and `purgeMediaChange` in the same files.
- **Test scenarios:**
  - Publishing a project purges `projects:<id>`, `list:projects` and `feed`.
  - The captured-doc map keeps two docs with the same id but different collection slugs apart (unit-level, with a fake second slug).
  - An autosave on a draft purges nothing.
  - Unpublishing a published doc purges its tags. Deleting a published doc purges its tags.
  - Tags contain no comma, and a page never exceeds `MAX_TAGS_PER_PAGE`.
- **Verification:** the purge int suite and the shared and web tag tests pass with the new shapes, and no `project:`/`featured` tag remains in the code.

### U2. Photo series relabel, sortable dates and migration check

- **Goal:** Existing projects show up as Photo series with a sortable date, and no data is lost.
- **Requirements:** R1, R3, R4, R24; KTD1, KTD4.
- **Dependencies:** U1.
- **Files:**
  - `apps/cms/src/collections/Projects.ts`, `apps/cms/src/fields/dates.ts` (new, the shared `sortDate`/`period` fields)
  - `apps/cms/src/migrations/<ts>_photo_series_dates.ts` (+ `.json`, `index.ts`)
  - `scripts/check-migrations.mjs` (new), `apps/cms/tests/int/content.int.spec.ts`
- **Approach:**
  1. Set labels "Serie fotografiche"/"Photo series" and an admin group "Archivio". Reword the admin descriptions for a personal archive.
  2. Add `sortDate` (required, date, index) via the shared field helper, and relabel the existing `date` field as the display period.
  3. Generate the migration, then extend its `up`, in the same migration, with a backfill per KTD4: `projects.sort_date` from `projects.created_at`, and each `_projects_v` row's version sort date from its parent project's `created_at` (join on `parent_id`; column names come from the generated SQL). The columns stay nullable because the collection has drafts. The `down` drops the columns.
  4. Add `scripts/check-migrations.mjs`, a single-purpose script, not a reusable harness:
     1. Start a throwaway PGlite.
     2. Check out the feature's base commit (`main`) into a temporary git worktree, run `pnpm install --offline` there, and run its `pnpm --filter cms seed` against the PGlite URL. That migrates and seeds the old schema with the old config.
     3. From the current tree, run `pnpm --filter cms migrate` against the same database.
     4. Assert the row counts and dates below, then remove the worktree and the database.
- **Execution note:** write the migration check first and watch it fail on a plain generated migration (null `sortDate` on seeded rows) before adding the backfill.
- **Patterns to follow:** `apps/cms/src/migrations/20261109_224355_mcp_media_from_admin.ts` for a hand-edited generated migration, `scripts/dev-db.mjs` for starting PGlite.
- **Test scenarios:**
  - After migrating seeded data, every project has a `sortDate` equal to its own `createdAt`, and every version of it has the same `sortDate` as the project.
  - The count of projects, `projects_locales`, block rows and `_projects_v` rows is unchanged after migrating.
  - Creating a photo series without a `sortDate` is refused on publish and allowed as a draft.
- **Verification:** the migration check passes, and the admin shows "Photo series" with all existing content intact.

### U3. Videos, Websites, Posts and Letture collections

- **Goal:** The four new kinds exist in the admin with the full editing toolset, the demo guard and MCP.
- **Requirements:** R1, R2, R5–R8, R16, R17, R24; KTD2, KTD6, KTD9, KTD13.
- **Dependencies:** U2.
- **Files:**
  - `apps/cms/src/collections/{VideoEntries,Websites,Posts,Letture}.ts` (new), `apps/cms/src/collections/Videos.ts`
  - `apps/cms/src/payload.config.ts`, `apps/cms/src/preview/live-preview.ts`, `apps/cms/src/plugins/mcp.ts`, `apps/cms/src/plugins/demo-guard/preferences.ts`, `apps/cms/src/globals/Profile.ts`
  - `apps/cms/src/migrations/<ts>_archive_collections.ts` (+ `.json`, `index.ts`), `apps/cms/src/payload-types.ts`
  - `apps/cms/tests/int/{content,demo-guard,live-preview,mcp,purge}.int.spec.ts`
- **Approach:**
  1. Copy the projects config shape for each: versions with autosave and scheduled publish, `readPublished` access, owner/demo update, the purge factory from U1, live preview, unique non-localized `slug`, `sortDate` + `period` from U2's helper, and explicit GraphQL names.
  2. Fields per kind follow R5–R8. Video entries have a `source` radio per KTD9. Websites get `stack` as a text array and `approach` as an array of title/body points to match the case studies. Posts follow KTD6, and their body uses the limited editor from KTD7. Letture localize the note only.
  3. Relabel the `videos` upload collection to "Video files" (KTD2).
  4. Register the collections before `demoGuard()`, add each slug to the preference allow-list, and register each in MCP per KTD13.
  5. Reword the Profile and MCP descriptions for a personal archive (R24). Regenerate types and the migration.
- **Patterns to follow:** `apps/cms/src/collections/Projects.ts`, `apps/cms/tests/int/content.int.spec.ts` helpers.
- **Test scenarios:**
  - A video with `source: embed`, a YouTube URL and a poster publishes.
  - Covers AE5. A video with an attached file saved with `source: embed` and a URL keeps the URL and has no file afterwards. The reverse switch clears the URL.
  - A project and a website with the same numeric id published in one request each purge only their own doc tag.
  - An embed URL that is not YouTube or Vimeo, or has no parseable id, is refused on publish.
  - An embedded video without a poster is refused on publish.
  - Anonymous reads of each new collection return only published docs.
  - Covers AE3. The demo account's update to a video entry, website, post or letture entry is rejected over REST, GraphQL and the local API.
  - The preview key can read drafts of each new kind and cannot write.
  - Live preview returns a URL and token for a saved doc of each kind, and none for a doc that is not saved yet.
  - MCP lists `find/create/update` tools for all five collections and no delete tool. A created post through MCP is a draft and purges nothing.
  - Publishing a website purges `websites:<id>`, `list:websites` and `feed`.
  - English text on a letture note falls back to Italian. A post has no per-locale text.
- **Verification:** the int suites pass, and the admin shows the "Archivio" group with five content kinds and "Video files" under Media.

### U4. Section routing, language switch, redirects and navigation

- **Goal:** Every section has its address in both languages, old addresses redirect, and the menu fits on small screens.
- **Requirements:** R9, R11, R13, R14; KTD10, KTD11.
- **Dependencies:** none (can run in parallel with Phase A).
- **Files:**
  - `apps/web/src/lib/i18n.ts`, `apps/web/tests/i18n.test.ts`
  - `apps/web/astro.config.mjs`, delete `apps/web/src/pages/{portfolio,en/portfolio}.astro` and `apps/web/src/pages/{projects,en/projects}/[slug].astro`
  - `apps/web/src/components/Navbar.astro`, `apps/web/src/components/sections/NavSection.astro`, `apps/web/tests/components.test.ts`
- **Approach:**
  1. Add the section table and `sectionPath(kind, locale, slug?)`. Make `switchLocalePath` translate the first segment through the table.
  2. Add the dictionary strings for the five sections in both locales (the parity test enforces both).
  3. Add `redirects` for `/portfolio`, `/en/portfolio`, `/projects/[slug]` and `/en/projects/[slug]` to their photo equivalents, then delete the old page files.
  4. Rebuild the navbar: five sections plus Lab and Info.
     - Below a named breakpoint constant, the links and the language switch collapse into a `<details>`-based menu, so the list stays reachable without JavaScript.
     - A small script adds closing on Escape and on link click, returning focus to the toggle.
     - No client framework.
  5. In the homepage `NavSection`, drop the "all projects" card and keep the contact card, since the feed and navbar now lead to the sections.
- **Patterns to follow:** existing `localePath`; the `Astro.redirect` precedent in `apps/web/src/pages/lab/berlin-3d.astro` documents the redirect intent.
- **Test scenarios:**
  - `switchLocalePath('/foto/x')` is `/en/photos/x` and back. The same holds for every section, including `/letture` ↔ `/en/reading`.
  - `switchLocalePath` on `/info` and `/lab` behaves as before.
  - Covers AE2. The built redirect config maps `/projects/supernova` to `/foto/supernova` and `/en/projects/supernova` to `/en/photos/supernova`, both permanent.
  - The navbar renders all seven links and the language switch in both locales.
  - The collapsed menu toggle has an accessible name. Pressing Escape or following a link closes the menu and returns focus to the toggle.
  - With scripts disabled, the menu still opens and its links work.
- **Verification:** the web tests pass, and `astro check` reports no errors.

### U5. Web data layer, mappers, rich text and embeds

- **Goal:** The web app can read and safely map every kind, render post bodies, and parse embed links.
- **Requirements:** R5, R7, R12, R15; KTD6, KTD7, KTD8.
- **Dependencies:** U3.
- **Files:**
  - `apps/web/src/lib/payload.ts`, `apps/web/src/lib/mappers.ts`, `apps/web/src/lib/richtext.ts` (new), `apps/web/src/lib/embed.ts` (new)
  - `apps/web/package.json` (add `@payloadcms/richtext-lexical` from the catalog)
  - `apps/web/tests/{mappers,richtext,embed}.test.ts`
- **Approach:**
  1. Add list and by-slug getters per kind, and preview getters mirroring `getPreviewProject`.
  2. Add `mapVideoEntry`, `mapWebsite`, `mapPost`, `mapLettura` and a `FeedItem` shape. Every mapper collects media tags.
  3. `richtext.ts` wraps `convertLexicalToHTML` with a custom upload converter that uses `mapImage`, and `internalDocToHref` built on `sectionPath`. External links go through `safeUrl`. It returns the HTML and the media tags it touched.
  4. `embed.ts` parses YouTube (`watch?v=`, `youtu.be/`, `/shorts/`, `/embed/`) and Vimeo URLs into `{provider, id}` and builds the privacy-host iframe URL (KTD8).
- **Patterns to follow:** `mapProject`, `mapImage`, `safeUrl` and the mocked-fetch client tests in `apps/web/tests/mappers.test.ts`.
- **Test scenarios:**
  - Each mapper maps a populated doc to its view, and returns null for a missing doc.
  - A post body with a heading, a list, a link and an uploaded image renders to HTML with the site's srcset and collects that image's media tag.
  - A `javascript:` link in a post body is not rendered as a link.
  - An internal link to a website in a post body renders as `/siti/<slug>` on the Italian page and `/en/websites/<slug>` on the English one.
  - Each supported YouTube URL form and a Vimeo URL parse to the right id. A non-video URL or a URL with a malformed id returns null.
  - The built iframe URL uses `youtube-nocookie.com` or `player.vimeo.com` with `dnt=1`, and never echoes the raw input.
  - A post mapped for the `en` locale with `language: it` carries a language tag. The same post for `it` does not.
- **Verification:** the web unit tests pass, and `astro check` reports no errors.

### U6. Section pages and views

- **Goal:** Each section has its list and detail pages in both languages.
- **Requirements:** R9, R12, R15; KTD8, KTD11.
- **Dependencies:** U4, U5.
- **Files:**
  - `apps/web/src/pages/{foto,video,siti,blog,letture}/index.astro`, `apps/web/src/pages/{foto,video,siti,blog}/[slug].astro`, and the matching `apps/web/src/pages/en/{photos,videos,websites,blog,reading}/...`
  - `apps/web/src/views/{PhotoSeriesList,PhotoSeries,VideoList,Video,WebsiteList,Website,PostList,Post,LettureList}View.astro`
  - `apps/web/src/components/{VideoPlayer,EmbedFacade,LanguageTag,ItemCard}.astro`, `apps/web/src/scripts/embed-facade.ts`, `apps/web/src/components/PreviewBridge.astro`
  - `apps/web/tests/components.test.ts`
- **Approach:**
  1. Page files stay thin: fetch, `cachePage` with the doc and list tags, render the view. A missing item gets a 404 and no cache, as today.
  2. Photo series reuse today's `PortfolioView`/`ProjectView` components under the new names.
  3. The video detail page uses a `VideoPlayer` with controls for uploads, and the `EmbedFacade` for embeds:
     - The poster sits in a box with the video's aspect ratio.
     - The play control is a native `<button>` whose accessible name includes the video title.
     - On click, an iframe with a `title` replaces the poster in the same box, and focus moves to it.
     - A `<noscript>` link to the video on YouTube or Vimeo covers visitors without JavaScript.
  4. Lists are sorted by `-sortDate`, unpaginated for now. Letture entries link out with `rel="noopener"` and show the author.
  5. One `ItemCard` serves the section lists and the homepage feed. It is a text-first row: flat uppercase kind label and date, title, and an optional cover. Items without a cover render as text only, with no placeholder. It has no borders, radius or pills, per the site's flat style.
  6. Every list view has an empty state, one short line in each language ("Ancora niente qui." / "Nothing here yet."). The section stays in the navigation.
  7. Posts show `LanguageTag`, flat uppercase text (IT/EN) with an accessible label of the full language name. Where the post's language differs from the page's, the post body and its list item carry `lang` set to the post's language.
  8. The facade script registers in `PreviewBridge` re-init.
- **Patterns to follow:** `apps/web/src/pages/portfolio.astro`, `apps/web/src/views/ProjectView.astro`, `apps/web/src/scripts/gallery.ts` (idempotent init).
- **Test scenarios:**
  - Covers AE1. The English post page for an Italian post renders the Italian body with an IT tag. The English blog list shows the same tag.
  - The embed facade renders a poster and a native play button named after the video, and no iframe until clicked. Clicking inserts exactly one titled iframe with the privacy-host URL.
  - A list view with no items renders the empty-state line in each locale.
  - An Italian post on an English page has `lang="it"` on its body, and its tag's accessible label reads "Italian".
  - Re-initialising the facade after a preview morph does not bind twice.
  - Covers AE5. An uploaded video renders a `<video>` with controls, its poster and a WebM source first when set.
  - The letture list renders title, author, note and an external link, and has no detail route.
  - Each section's list page renders in both locales with the correct language-switch target.
- **Verification:** every section URL in both languages renders with seeded content, and the web tests pass.

### U7. Homepage feed and preview targets

- **Goal:** The homepage shows the newest items of every kind, and live preview works for every kind.
- **Requirements:** R10, R16; KTD5.
- **Dependencies:** U6.
- **Files:**
  - `apps/web/src/lib/feed.ts` (new), `apps/web/src/pages/{index,en/index}.astro`, `apps/web/src/views/HomeView.astro`, `apps/web/src/components/sections/FeedSection.astro` (new)
  - `apps/web/src/lib/preview.ts`, `apps/web/src/pages/preview/[...target].astro`
  - `apps/web/tests/{feed,preview}.test.ts`
- **Approach:**
  1. `feed.ts` implements KTD5 and returns items plus tags.
  2. `HomeView` keeps the hero, then a `FeedSection` that renders items through U6's `ItemCard`. The alternating `ContentSection` layout is dropped. Letture items link out.
  3. Extend `parsePreviewTarget` and the preview route with one branch per kind. A Letture draft previews as the Letture list with the draft entry included. The profile preview loads the feed instead of the featured list.
- **Patterns to follow:** today's `HomeView` and `ContentSection`, and the local fake CMS server in `apps/web/tests/preview.test.ts`.
- **Test scenarios:**
  - Covers AE4. With items of all five kinds, the feed returns them newest first, capped at `FEED_SIZE`.
  - When one kind has more recent items than `FEED_SIZE`, older items of other kinds drop out and none is duplicated.
  - A kind with no published items is simply absent, and an empty archive renders the hero with no feed.
  - The home page's cache tags include `feed` and the tags of every shown item.
  - The preview route renders a draft of each new kind from a valid token, and returns 404 for an unknown kind.
  - A Letture draft preview renders the Letture list containing the draft entry.
- **Verification:** the homepage shows mixed items under the hero in both locales, and live preview updates for each kind.

### U8. Seed and import

- **Goal:** A fresh clone shows every section, and Stefano's real content can be imported repeatably.
- **Requirements:** R19–R23, R25; KTD12.
- **Dependencies:** U3.
- **Files:**
  - `apps/cms/src/seed/index.ts`, `apps/cms/src/seed/media/`
  - `apps/cms/src/import/run.ts`, `apps/cms/src/import/data.ts` (new), `apps/cms/package.json` (an `import` script)
  - `apps/cms/tests/int/{content,import}.int.spec.ts`
- **Approach:**
  1. The seed adds one or two sample items per new kind, including one embedded video with a poster and one post with an image, and sets `sortDate` on sample projects.
  2. Websites: `data.ts` holds the seven case studies copied once from `../portfolio/src/data/projects.ts`, with each cover's file path. `year` becomes `period`, and `sortDate` is 1 January of the last year in it. Upload each cover, then create the website published, in the `it` locale.
  3. Videos: upload each mp4 as a Video file and create a draft video entry titled from the filename, with no `sortDate`. The files all share one checkout timestamp, so Stefano sets the real date before publishing.
  4. Posts: parse the frontmatter and Markdown of `su-meditazioni.md` and convert it with Payload's Markdown-to-Lexical converter. Publish it with `language: it`.
  5. Letture: two hard-coded entries with author, original URL and an empty note for Stefano to fill. They are created as drafts, so the note is written before publishing.
  6. Every step skips items that already exist by slug or filename, and the script prints what it created and skipped.
  7. Against a remote database it follows KTD12's environment check and final awaited purge.
- **Patterns to follow:** `apps/cms/src/seed/index.ts` (idempotency, upload helper, `assertNoExampleSecrets`).
- **Test scenarios:**
  - Covers AE6. Importing from a fixture folder of three mp4 files creates three unpublished video entries named after the files, and the anonymous API returns none of them.
  - Running the import twice creates nothing the second time.
  - A website fixture imports with its stack, approach points, links and cover.
  - The post import produces a published Italian post whose body contains the source's paragraphs.
  - The import refuses to run against a non-local database without the explicit flag, or with the flag but without `WEB_URL` and `REVALIDATE_SECRET`.
  - A website whose `year` is "2024–2026" imports with `period` "2024–2026" and `sortDate` 2026-01-01.
  - Running the seed twice still changes nothing.
- **Verification:** after `pnpm dev`, every section shows sample content, and running the import locally creates 7 websites, 14 draft videos, 1 post and 2 draft letture.

### U9. End-to-end tests, copy and docs

- **Goal:** The whole stack is covered end to end, and the docs describe the archive.
- **Requirements:** R14, R16, R24, R26.
- **Dependencies:** U7, U8.
- **Files:**
  - `apps/cms/tests/e2e/{helpers,smoke,demo,live-preview}.e2e.ts`
  - `README.md`, `docs/architecture.md`, `docs/plans/2026-11-09-1656-feat-payload-cms-photography-portfolio-plan.md` (supersession note only)
- **Approach:**
  1. Update the helpers to "Photo series" and the new routes, and add an `openDoc(collection, title)` helper.
  2. The smoke test checks the hero, a feed item of each seeded kind, and one page per section.
  3. Add a demo test on a video entry, and an owner test that publishes a website dated later than every seeded item and sees it at the top of the feed.
  4. Rewrite the README intro, content model, MCP and test sections, and update the architecture doc's content model, tags table, MCP and tests sections.
  5. Add a one-line note at the top of the old plan pointing to this plan for the purpose and scope that changed.
- **Test scenarios:**
  - Covers AE3. The demo account edits a video entry title, sees it in live preview, presses Save, gets the notice, and the public page is unchanged.
  - Covers AE4. The owner publishes a website, and the homepage feed shows it first after reload.
  - Covers AE2. Visiting `/projects/<seeded slug>` lands on `/foto/<seeded slug>`.
  - The language switch on `/foto/<slug>` goes to `/en/photos/<slug>`.
- **Verification:** the e2e tests are written and type-check, Stefano's run of the suite on a fresh stack passes, and no doc still describes the site as a photography portfolio or a Payload showcase.

---

## Verification Contract

| Gate | Command | Applies to |
|---|---|---|
| Shared tests | `pnpm --filter @repo/shared test` | U1 |
| CMS integration (needs `pnpm db` running) | `pnpm --filter cms test:int` | U1, U2, U3, U8 |
| Migration check | `node scripts/check-migrations.mjs` | U2, U3 |
| Web unit tests | `pnpm --filter web test` | U1, U4–U7 |
| Types | `pnpm --filter cms typecheck`, `pnpm --filter @repo/shared typecheck` | all |
| Web build (runs `astro check`) | `pnpm --filter web build` | U4–U7 |
| End to end (run by Stefano) | `pnpm --filter cms test:e2e` | U9 |

Per the owner's standing preference, the implementer does not start dev servers, run Playwright or drive a browser. It runs every other gate. Stefano runs `pnpm dev` and the end-to-end suite, and checks the pages himself. The migration check uses its own throwaway PGlite and is not a dev server.

## Definition of Done

- Every requirement R1–R26 is met or explicitly deferred in Scope Boundaries.
- Every gate in the Verification Contract passes.
- Every migration is generated by Payload, committed with its `.json` snapshot, and passes the migration check.
- `payload-types.ts` and the admin import map are regenerated and committed.
- No `project:`, `featured` or `portfolio` cache tag, `/projects/` link or "photographer" copy remains outside the redirects and the superseded plan.
- Abandoned experiments and dead code from approaches that did not pan out are removed from the diff.
