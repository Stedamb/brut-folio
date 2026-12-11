import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Payload } from 'payload'
import { FEED_TAG, listTag } from '@repo/shared/cache-tags'

import { send } from '../hooks/purge'
import { sortDateFromPeriod } from '../seed/dates'
import { LETTURE, POST_FILE, VIDEOS_DIR, WEBSITES, type WebsiteSource } from './data'
import { markdownToPostBody, parseFrontmatter } from './markdown'

// The four kinds the import fills, plus the homepage feed that shows all of them. The hooks'
// own purges run through `waitUntil`, which only completes on Vercel, so the script sends this
// one itself and waits for it.
export const IMPORT_PURGE_TAGS = [listTag('video-entries'), listTag('websites'), listTag('posts'), listTag('letture'), FEED_TAG]

const VIDEO_EXTENSION = '.mp4'

export type ImportOptions = {
  // The folder that holds the sibling repos the media is read from.
  mediaRoot: string
  // Overridable so the tests can import a small fixture instead of the real case studies.
  websites?: WebsiteSource[]
  log?: (line: string) => void
}

export type ImportSummary = { created: number; skipped: number }

const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export async function runImport(payload: Payload, options: ImportOptions): Promise<ImportSummary> {
  const { mediaRoot, websites = WEBSITES, log = console.log } = options
  const summary: ImportSummary = { created: 0, skipped: 0 }
  const created = (what: string) => {
    summary.created++
    log(`created ${what}`)
  }
  const skipped = (what: string) => {
    summary.skipped++
    log(`skipped ${what} (already there)`)
  }

  // Drafts count too, so a draft the owner is editing is never created a second time.
  const exists = async (collection: 'video-entries' | 'websites' | 'posts' | 'letture', slug: string) =>
    (await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, draft: true, depth: 0, overrideAccess: true })).docs.length > 0

  // Media is matched by stored file name, like the seed does, so a second run reuses it.
  const upload = async (collection: 'images' | 'videos', file: string, data: Record<string, unknown>) => {
    const existing = await payload.find({ collection, where: { filename: { equals: path.basename(file) } }, limit: 1, depth: 0, overrideAccess: true })
    if (existing.docs[0]) return existing.docs[0]
    return payload.create({ collection, data: data as never, filePath: file, locale: 'it', overrideAccess: true })
  }

  // 1. Websites: published, with their cover.
  for (const site of websites) {
    if (await exists('websites', site.slug)) {
      skipped(`website ${site.slug}`)
      continue
    }
    const cover = await upload('images', path.join(mediaRoot, site.cover), { alt: `${site.title} home page` })
    await payload.create({
      collection: 'websites',
      data: {
        slug: site.slug,
        title: site.title,
        kind: site.kind,
        period: site.period,
        sortDate: sortDateFromPeriod(site.period),
        summary: site.summary,
        url: site.url,
        repository: site.repository,
        cover: cover.id,
        stack: site.stack,
        challenge: site.challenge,
        approach: site.approach,
        outcome: site.outcome,
        _status: 'published',
      } as never,
      locale: 'it',
      overrideAccess: true,
    })
    created(`website ${site.slug}`)
  }

  // 2. Videos: one draft per file, titled after it and left undated. The files share one
  // checkout timestamp, so no date is a better guess than that one; the owner sets the real
  // date and title before publishing.
  const videosDir = path.join(mediaRoot, VIDEOS_DIR)
  const files = (await readdir(videosDir)).filter((name) => name.toLowerCase().endsWith(VIDEO_EXTENSION)).sort()
  for (const name of files) {
    const base = path.basename(name, path.extname(name))
    const slug = slugify(base)
    if (await exists('video-entries', slug)) {
      skipped(`video ${slug}`)
      continue
    }
    const file = await upload('videos', path.join(videosDir, name), { title: base })
    await payload.create({
      collection: 'video-entries',
      data: { slug, title: base, source: 'upload', file: file.id, _status: 'draft' } as never,
      draft: true,
      locale: 'it',
      overrideAccess: true,
    })
    created(`video ${slug}`)
  }

  // 3. The post, in Italian, dated by its own publication date.
  const postSlug = slugify(path.basename(POST_FILE, '.md'))
  if (await exists('posts', postSlug)) {
    skipped(`post ${postSlug}`)
  } else {
    const { data, content } = parseFrontmatter(await readFile(path.join(mediaRoot, POST_FILE), 'utf8'))
    const published = new Date(data.pubDate)
    if (!data.title || Number.isNaN(published.getTime())) throw new Error(`${POST_FILE} needs a title and a valid pubDate in its frontmatter`)
    await payload.create({
      collection: 'posts',
      data: {
        slug: postSlug,
        title: data.title,
        language: 'it',
        sortDate: published.toISOString(),
        excerpt: data.description,
        body: markdownToPostBody(payload, content),
        _status: 'published',
      } as never,
      overrideAccess: true,
    })
    created(`post ${postSlug}`)
  }

  // 4. Letture, as drafts: the note is Stefano's to write before publishing.
  for (const reading of LETTURE) {
    if (await exists('letture', reading.slug)) {
      skipped(`lettura ${reading.slug}`)
      continue
    }
    await payload.create({
      collection: 'letture',
      data: { ...reading, _status: 'draft' } as never,
      draft: true,
      locale: 'it',
      overrideAccess: true,
    })
    created(`lettura ${reading.slug}`)
  }

  log(`import done: ${summary.created} created, ${summary.skipped} skipped`)
  return summary
}

// Throws when the purge did not go through, so the run fails loudly instead of leaving the
// live site showing stale lists.
export async function purgeImported(payload: Payload): Promise<void> {
  if (!(await send(payload, IMPORT_PURGE_TAGS))) throw new Error(`The cache purge for ${IMPORT_PURGE_TAGS.join(', ')} did not go through`)
}
