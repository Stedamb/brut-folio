# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People curious about Stefano and what they make and write, visiting without a commercial purpose.

## Product Purpose

brut-folio is a personal archive of its owner's photo series, videos, websites, posts and Letture (credited links to essays by other writers, with a note on why they matter). It succeeds when a visitor explores across all of these kinds.

## Positioning

One archive for everything its owner makes, writes and reads, with the newest items of every kind mixed on the homepage.

## Operating Context

The owner edits content in a Payload CMS (`apps/cms`), with drafts, scheduling and live preview. The public site (`apps/web`, Astro) renders it. A read-only demo login lets visitors try the admin.

## Capabilities and Constraints

- Five sections: Foto, Video, Siti, Blog, Letture. A Lab section collects experiments, and Info holds the contact form.
- Italian is served at `/`, English at `/en`; every page must stay available in both. A post keeps the language it was written in and carries a language tag.
- A cover is optional for some kinds, and Letture have none.
- Letture open the original source, not a page on this site.

## Brand Commitments

Confirmed by the owner as things future work must preserve:

- The ASCII skyline of Berlin at the top of the homepage.
- The homepage layout: large covers on alternating sides, each with a bordered card over its edge.
- Italian and English.

## Evidence on Hand

Local development uses seeded sample content (`apps/cms/src/seed`), credited in `apps/cms/src/seed/media/CREDITS.md`. It is not the owner's work. The owner's real content is brought in by `apps/cms/src/import`.

## Product Principles

- Exploration comes first: help visitors move across all the kinds of content.
- Contact and the CMS demo are secondary to exploring the archive.
- Credit other people's work and link to its source.
