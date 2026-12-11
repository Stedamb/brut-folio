import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import config from '../../src/payload.config'
import { LETTURE, POST_FILE, VIDEOS_DIR, WEBSITES, type WebsiteSource } from '../../src/import/data'
import { assertImportAllowed } from '../../src/import/guard'
import { IMPORT_PURGE_TAGS, purgeImported, runImport } from '../../src/import'
import { parseFrontmatter } from '../../src/import/markdown'
import { sortDateFromPeriod } from '../../src/seed/dates'

// Uploads land in the app's media folder, where a name already taken gets a suffix. A name
// unique to this run keeps the stored file name predictable.
const RUN = Math.random().toString(36).slice(2, 8)
const VIDEO_NAMES = [`alpha-${RUN}.mp4`, `beta_two-${RUN}.mp4`, `gamma-${RUN}.mp4`]
const POST_PARAGRAPHS = ['Primo paragrafo del post di prova.', 'Secondo paragrafo, senza enfasi.']

const FIXTURE_SITE: WebsiteSource = {
  slug: 'fixture-site',
  title: 'Fixture Site',
  cover: `portfolio/src/assets/fixture-${RUN}.webp`,
  kind: 'client',
  period: '2024–2026',
  url: 'https://fixture.example',
  repository: 'https://github.com/example/fixture',
  stack: ['Astro', 'Payload CMS'],
  summary: 'A fixture.',
  challenge: 'Cover the import.',
  approach: [
    { title: 'First', body: 'First body.' },
    { title: 'Second', body: 'Second body.' },
  ],
  outcome: 'Tested.',
}

let payload: Payload
let root: string
const lines: string[] = []
const log = (line: string) => lines.push(line)
const options = () => ({ mediaRoot: root, websites: [FIXTURE_SITE], log })

const count = async (collection: 'video-entries' | 'websites' | 'posts' | 'letture' | 'images' | 'videos') =>
  (await payload.count({ collection, overrideAccess: true })).totalDocs

beforeAll(async () => {
  payload = await getPayload({ config })
  root = await mkdtemp(path.join(tmpdir(), 'import-fixture-'))
  const videos = path.join(root, VIDEOS_DIR)
  await mkdir(videos, { recursive: true })
  // Payload sniffs the type from the first bytes, so an MP4 header plus padding is enough.
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(32)])
  for (const name of VIDEO_NAMES) await writeFile(path.join(videos, name), mp4)
  // A file the import must ignore.
  await writeFile(path.join(videos, 'notes.txt'), 'not a video')
  await mkdir(path.join(root, 'portfolio/src/assets'), { recursive: true })
  await sharp({ create: { width: 800, height: 500, channels: 3, background: '#335577' } }).webp().toFile(path.join(root, FIXTURE_SITE.cover))
  await mkdir(path.dirname(path.join(root, POST_FILE)), { recursive: true })
  await writeFile(
    path.join(root, POST_FILE),
    `---\ntitle: Su "Prova"\ndescription: Una descrizione\npubDate: 2025-02-25\n---\n\n## Un titolo\n${POST_PARAGRAPHS[0]}\n\n${POST_PARAGRAPHS[1]}\n`,
  )
})

afterAll(async () => {
  // Deleting the documents also deletes their files from the media folder.
  await payload.delete({ collection: 'videos', where: { id: { exists: true } }, overrideAccess: true })
  await payload.delete({ collection: 'images', where: { id: { exists: true } }, overrideAccess: true })
  await rm(root, { recursive: true, force: true })
  await payload.db.drizzle.execute('DROP SCHEMA IF EXISTS cms_test CASCADE' as never)
  await payload.destroy()
})

describe('import', () => {
  it('creates the websites, draft videos, post and letture, and a second run creates nothing', async () => {
    const first = await runImport(payload, options())
    expect(first).toEqual({ created: 1 + VIDEO_NAMES.length + 1 + LETTURE.length, skipped: 0 })
    const counts = async () => ({
      websites: await count('websites'),
      videos: await count('video-entries'),
      posts: await count('posts'),
      letture: await count('letture'),
      images: await count('images'),
      files: await count('videos'),
    })
    const after = await counts()
    expect(after).toEqual({ websites: 1, videos: 3, posts: 1, letture: 2, images: 1, files: 3 })

    lines.length = 0
    const second = await runImport(payload, options())
    expect(second).toEqual({ created: 0, skipped: first.created })
    expect(await counts()).toEqual(after)
    expect(lines.filter((line) => line.startsWith('skipped'))).toHaveLength(first.created)
  })

  it('creates one unpublished video entry per mp4, titled after the file and undated, and hides them from anonymous reads', async () => {
    const { docs } = await payload.find({ collection: 'video-entries', draft: true, sort: 'slug', overrideAccess: true, depth: 1 })
    expect(docs.map((doc) => doc.title)).toEqual([`alpha-${RUN}`, `beta_two-${RUN}`, `gamma-${RUN}`])
    expect(docs.map((doc) => doc.slug)).toEqual([`alpha-${RUN}`, `beta-two-${RUN}`, `gamma-${RUN}`])
    for (const doc of docs) {
      expect(doc._status).toBe('draft')
      expect(doc.sortDate).toBeFalsy()
      expect(doc.source).toBe('upload')
      expect(typeof doc.file === 'object' && doc.file?.mimeType).toBe('video/mp4')
    }
    const anonymous = await payload.find({ collection: 'video-entries', overrideAccess: false })
    expect(anonymous.docs).toHaveLength(0)
    const files = await payload.find({ collection: 'videos', overrideAccess: true })
    expect(files.docs.map((doc) => doc.filename).sort()).toEqual(VIDEO_NAMES)
  })

  it('imports a website with its stack, approach, links, cover, period and date', async () => {
    const site = (await payload.find({ collection: 'websites', where: { slug: { equals: 'fixture-site' } }, depth: 1, overrideAccess: false })).docs[0]
    expect(site).toMatchObject({
      title: 'Fixture Site',
      kind: 'client',
      period: '2024–2026',
      url: 'https://fixture.example',
      repository: 'https://github.com/example/fixture',
      summary: 'A fixture.',
      challenge: 'Cover the import.',
      outcome: 'Tested.',
      stack: ['Astro', 'Payload CMS'],
      _status: 'published',
    })
    expect(site.approach?.map((point) => point.title)).toEqual(['First', 'Second'])
    expect(typeof site.cover === 'object' && site.cover?.filename).toBe(`fixture-${RUN}.webp`)
    expect(site.sortDate).toBe('2026-01-01T00:00:00.000Z')
  })

  it('imports the post as a published Italian post whose body holds the source paragraphs', async () => {
    const post = (await payload.find({ collection: 'posts', where: { slug: { equals: 'su-meditazioni' } }, overrideAccess: false })).docs[0]
    expect(post).toMatchObject({ title: 'Su "Prova"', language: 'it', excerpt: 'Una descrizione', _status: 'published', sortDate: '2025-02-25T00:00:00.000Z' })
    const text = JSON.stringify(post.body)
    for (const paragraph of POST_PARAGRAPHS) expect(text).toContain(paragraph)
    expect(text).toContain('Un titolo')
  })

  it('creates the two letture as drafts with an empty note', async () => {
    const { docs } = await payload.find({ collection: 'letture', draft: true, sort: 'slug', overrideAccess: true })
    expect(docs.map((doc) => [doc.slug, doc.author, doc.url])).toEqual(
      [...LETTURE].sort((a, b) => a.slug.localeCompare(b.slug)).map((l) => [l.slug, l.author, l.url]),
    )
    for (const doc of docs) {
      expect(doc._status).toBe('draft')
      expect(doc.note).toBeFalsy()
    }
    expect((await payload.find({ collection: 'letture', overrideAccess: false })).docs).toHaveLength(0)
  })
})

describe('import data', () => {
  it('holds the seven case studies with valid kinds and a year in every period', () => {
    expect(WEBSITES).toHaveLength(7)
    expect(new Set(WEBSITES.map((site) => site.slug)).size).toBe(7)
    for (const site of WEBSITES) {
      expect(['client', 'personal', 'side']).toContain(site.kind)
      expect(() => sortDateFromPeriod(site.period)).not.toThrow()
      expect(site.cover).toMatch(/\.webp$/)
      expect(site.approach.length).toBeGreaterThan(0)
    }
  })

  it('derives the date of a "2024–2026" period as 1 January 2026', () => {
    expect(sortDateFromPeriod('2024–2026')).toBe('2026-01-01T00:00:00.000Z')
  })

  it('reads flat frontmatter keys and returns the rest as content', () => {
    expect(parseFrontmatter('---\ntitle: "Quoted"\nn: 1\n---\nBody\n')).toEqual({ data: { title: 'Quoted', n: '1' }, content: 'Body\n' })
    expect(parseFrontmatter('No frontmatter').content).toBe('No frontmatter')
  })
})

describe('import guard', () => {
  const remote = 'postgres://user:pass@db.example.com:5432/app'
  const web = { WEB_URL: 'https://web.example', REVALIDATE_SECRET: 's3cret' }

  it('allows a local database and a missing DATABASE_URL without any flag', () => {
    expect(() => assertImportAllowed({ DATABASE_URL: 'postgres://postgres:postgres@127.0.0.1:5432/postgres' }, [])).not.toThrow()
    expect(() => assertImportAllowed({ DATABASE_URL: 'postgres://u:p@localhost/db' }, [])).not.toThrow()
    expect(() => assertImportAllowed({}, [])).not.toThrow()
  })

  it('refuses a remote database without the flag, even when WEB_URL and REVALIDATE_SECRET are set', () => {
    expect(() => assertImportAllowed({ DATABASE_URL: remote, ...web }, [])).toThrow(/--allow-remote/)
  })

  it('refuses a remote database with the flag but without WEB_URL or REVALIDATE_SECRET', () => {
    expect(() => assertImportAllowed({ DATABASE_URL: remote }, ['--allow-remote'])).toThrow(/WEB_URL and REVALIDATE_SECRET/)
    expect(() => assertImportAllowed({ DATABASE_URL: remote, WEB_URL: web.WEB_URL }, ['--allow-remote'])).toThrow(/REVALIDATE_SECRET/)
  })

  it('allows a remote database with the flag or the env switch plus WEB_URL and REVALIDATE_SECRET', () => {
    expect(() => assertImportAllowed({ DATABASE_URL: remote, ...web }, ['--allow-remote'])).not.toThrow()
    expect(() => assertImportAllowed({ DATABASE_URL: remote, IMPORT_ALLOW_REMOTE: '1', ...web }, [])).not.toThrow()
  })
})

describe('import purge', () => {
  const saved = { WEB_URL: process.env.WEB_URL, REVALIDATE_SECRET: process.env.REVALIDATE_SECRET }
  afterEach(() => {
    vi.unstubAllGlobals()
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })

  it('awaits one purge of the four list tags and the feed', async () => {
    process.env.WEB_URL = 'https://web.example'
    process.env.REVALIDATE_SECRET = 's3cret'
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await purgeImported(payload)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit]
    expect(String(url)).toBe('https://web.example/api/revalidate')
    expect(JSON.parse(init.body as string).tags).toEqual(['list:video-entries', 'list:websites', 'list:posts', 'list:letture', 'feed'])
    expect(IMPORT_PURGE_TAGS).toHaveLength(5)
  })

  it('fails when the purge is refused', async () => {
    process.env.WEB_URL = 'https://web.example'
    process.env.REVALIDATE_SECRET = 's3cret'
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 401 })))
    await expect(purgeImported(payload)).rejects.toThrow(/did not go through/)
  })
})
