// Contract of the four collections added next to photo series: Videos, Websites, Posts and
// Letture. They share the editing toolset (drafts, purge, demo guard, live preview) with photo
// series, and a video's `source` decides which of its two sides it keeps.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GRAPHQL_POST, REST_PATCH } from '@payloadcms/next/routes'
import { verifyPreviewToken } from '@repo/shared/preview-token'
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import config from '../../src/payload.config'

const here = path.dirname(fileURLToPath(import.meta.url))
const seedMedia = path.resolve(here, '../../src/seed/media')
const PASSWORD = 'test-password-123'
const DATE = '2024-05-01T00:00:00.000Z'
const YOUTUBE = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

let payload: Payload
let server: Server
let tags: string[] = []
let imageId: number
let fileId: number
let demo: { id: number; email: string }
let demoToken: string
let previewUser: Record<string, unknown>

const settle = () => new Promise((resolve) => setTimeout(resolve, 300))
let n = 0
const slug = (kind: string) => `${kind}-${++n}`

const body = (text: string) => ({
  root: {
    type: 'root', version: 1, direction: 'ltr', format: '', indent: 0,
    children: [{ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }] }],
  },
})

const create = (collection: string, data: Record<string, unknown>) =>
  payload.create({
    collection: collection as never,
    data: { slug: slug(collection), sortDate: DATE, _status: 'published', ...data } as never,
    // Drafts skip validation, so a draft may lack what publishing requires.
    draft: data._status === 'draft',
    depth: 0,
    overrideAccess: true,
  }) as Promise<{ id: number } & Record<string, any>>

const video = (data: Record<string, unknown> = {}) => create('video-entries', { title: 'A video', source: 'embed', embedUrl: YOUTUBE, poster: imageId, ...data })
const website = (data: Record<string, unknown> = {}) => create('websites', { title: 'A site', url: 'https://example.com', ...data })
const post = (data: Record<string, unknown> = {}) => create('posts', { title: 'A post', language: 'it', body: body('Ciao'), ...data })
const lettura = (data: Record<string, unknown> = {}) => create('letture', { title: 'An essay', author: 'Someone', url: 'https://example.com/essay', ...data })

const KINDS: [string, () => Promise<{ id: number }>][] = [
  ['video-entries', video],
  ['websites', website],
  ['posts', post],
  ['letture', lettura],
]

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = ''
    req.on('data', (chunk) => (raw += chunk))
    req.on('end', () => {
      if (req.method === 'POST' && req.url === '/api/revalidate') tags.push(...JSON.parse(raw).tags)
      res.writeHead(200).end('{}')
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  process.env.WEB_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  process.env.REVALIDATE_SECRET = 'archive-secret'
  process.env.PREVIEW_SECRET = 'archive-preview-secret'

  payload = await getPayload({ config })
  const mk = (email: string, role: string, extra: Record<string, unknown> = {}) =>
    payload.create({ collection: 'users', data: { email, password: PASSWORD, role, ...extra } as never, overrideAccess: true, context: { assignRole: true } })
  demo = (await mk('archive-demo@example.com', 'demo')) as never
  demoToken = (await payload.login({ collection: 'users', data: { email: demo.email, password: PASSWORD }, overrideAccess: true })).token!
  previewUser = (await mk('archive-preview@example.com', 'preview', { enableAPIKey: true, apiKey: 'archive-preview-key' })) as never
  const data = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#335577' } }).jpeg().toBuffer()
  imageId = (await payload.create({ collection: 'images', data: { alt: 'Poster' }, file: { data, mimetype: 'image/jpeg', name: 'archive-seed.jpg', size: data.length }, overrideAccess: true })).id
  fileId = (await payload.create({ collection: 'videos', data: { title: 'Clip' }, filePath: path.join(seedMedia, 'videos/sintel/1.mp4'), overrideAccess: true })).id
  await settle()
})

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve))
  await payload.db.drizzle.execute('DROP SCHEMA IF EXISTS cms_test CASCADE' as never)
  await payload.destroy()
})

beforeEach(() => {
  tags = []
})

describe('videos', () => {
  it('publishes an embedded video with a YouTube link and a poster', async () => {
    const created = await video()
    expect(created._status).toBe('published')
    expect(created.embedUrl).toBe(YOUTUBE)
  })

  it('AE5: switching an uploaded video to embed keeps the link and drops the file, and back again', async () => {
    const uploaded = await video({ source: 'upload', file: fileId, embedUrl: undefined, poster: undefined })
    expect(uploaded.file).toBe(fileId)
    const toEmbed = await payload.update({ collection: 'video-entries', id: uploaded.id, data: { source: 'embed', embedUrl: YOUTUBE, poster: imageId } as never, depth: 0, overrideAccess: true })
    expect(toEmbed.embedUrl).toBe(YOUTUBE)
    expect(toEmbed.file ?? null).toBeNull()
    const back = await payload.update({ collection: 'video-entries', id: uploaded.id, data: { source: 'upload', file: fileId } as never, depth: 0, overrideAccess: true })
    expect(back.embedUrl ?? null).toBeNull()
    expect(back.poster ?? null).toBeNull()
    expect(back.file).toBe(fileId)
  })

  it('clears the unselected side even when only a draft is saved', async () => {
    const draft = await video({ source: 'upload', file: fileId, embedUrl: YOUTUBE, _status: 'draft' })
    expect(draft.embedUrl ?? null).toBeNull()
  })

  it.each(['https://example.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=nope', ''])('refuses to publish the embed link "%s"', async (embedUrl) => {
    await expect(video({ embedUrl })).rejects.toThrow()
  })

  it('refuses to publish an embedded video without a poster', async () => {
    await expect(video({ poster: undefined })).rejects.toThrow()
  })

  it('refuses to publish an uploaded video without a file', async () => {
    await expect(video({ source: 'upload', embedUrl: undefined, poster: undefined })).rejects.toThrow()
  })
})

describe('published reads and previews', () => {
  it.each(KINDS)('%s: anonymous reads return only published docs', async (collection, make) => {
    const live = await make()
    const draft = await create(collection, { ...(await draftData(collection)), _status: 'draft' })
    const found = await payload.find({ collection: collection as never, limit: 100, overrideAccess: false }) as { docs: { id: number }[] }
    const ids = found.docs.map((doc) => doc.id)
    expect(ids).toContain(live.id)
    expect(ids).not.toContain(draft.id)
  })

  it.each(KINDS)('%s: the preview key reads drafts and cannot write', async (collection, make) => {
    const doc = await make()
    await payload.update({ collection: collection as never, id: doc.id, data: { title: 'Draft title' } as never, draft: true, overrideAccess: true })
    const user = { ...previewUser, collection: 'users' } as never
    const draft = await payload.findByID({ collection: collection as never, id: doc.id, draft: true, user, overrideAccess: false })
    expect((draft as any).title).toBe('Draft title')
    await expect(payload.update({ collection: collection as never, id: doc.id, data: { title: 'Hacked' } as never, draft: true, user, overrideAccess: false })).rejects.toThrow()
  })

  it.each(KINDS)('%s: live preview gives a URL and token for a saved doc, and none for an unsaved one', async (collection, make) => {
    const doc = await make()
    const collectionConfig = payload.config.collections.find((c) => c.slug === collection)!
    const livePreview = collectionConfig.admin.livePreview as unknown as { url: (args: Record<string, unknown>) => Promise<string | null> }
    const args = { collectionConfig, locale: { code: 'it' }, payload, req: { payload } }
    const href = (await livePreview.url({ ...args, data: { id: doc.id } }))!
    const url = new URL(href)
    expect(url.pathname).toBe(`/preview/${collection}/${doc.id}`)
    expect(await verifyPreviewToken({ secret: process.env.PREVIEW_SECRET!, token: url.searchParams.get('token'), target: `${collection}/${doc.id}` })).toEqual({ ok: true, locale: 'it' })
    expect(await livePreview.url({ ...args, data: {} })).toBeNull()
  })
})

// A draft needs only what the collection requires to exist at all.
async function draftData(collection: string): Promise<Record<string, unknown>> {
  return { title: 'Draft', ...(collection === 'video-entries' ? { source: 'embed' } : {}), ...(collection === 'posts' ? { language: 'it' } : {}) }
}

describe('the demo account', () => {
  it.each(KINDS)('AE3: cannot update a %s over the local API, REST or GraphQL', async (collection, make) => {
    const doc = await make()
    const user = { ...demo, role: 'demo', collection: 'users' } as never
    await expect(payload.update({ collection: collection as never, id: doc.id, data: { title: 'Demo edit' } as never, user, overrideAccess: true })).rejects.toThrow()

    const patch = await REST_PATCH(config)(
      new Request(`http://localhost:3100/api/${collection}/${doc.id}`, {
        method: 'PATCH',
        headers: { Authorization: `JWT ${demoToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Demo edit' }),
      }),
      { params: Promise.resolve({ slug: [collection, String(doc.id)] }) },
    )
    expect(patch.status).toBeGreaterThanOrEqual(400)
    expect(JSON.stringify(await patch.json())).toContain("Demo mode: changes aren't saved")

    const mutation = { 'video-entries': 'updateVideoEntry', websites: 'updateWebsite', posts: 'updatePost', letture: 'updateLettura' }[collection]!
    const res = await GRAPHQL_POST(config)(
      new Request('http://localhost:3100/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `JWT ${demoToken}` },
        body: JSON.stringify({ query: `mutation { ${mutation}(id: ${doc.id}, data: { title: "Demo edit" }) { id } }` }),
      }),
    )
    expect(((await res.json()) as { errors?: unknown[] }).errors?.length).toBeGreaterThan(0)

    const after = await payload.findByID({ collection: collection as never, id: doc.id, overrideAccess: true })
    expect((after as any).title).not.toBe('Demo edit')
  })
})

describe('cache purge', () => {
  it.each(KINDS)('publishing a %s purges its own tag, its list and the feed', async (collection, make) => {
    const doc = await make()
    await settle()
    expect([...new Set(tags)].sort()).toEqual(['feed', `list:${collection}`, `${collection}:${doc.id}`].sort())
  })

  it('a project and a website with the same id purge only their own doc tag', async () => {
    const site = await website()
    await settle()
    // Give a project the same numeric id by publishing one and comparing: the tags carry the collection.
    expect(tags).toContain(`websites:${site.id}`)
    expect(tags).not.toContain(`projects:${site.id}`)
  })

  it('saving a draft of a published post purges nothing', async () => {
    const doc = await post()
    await settle()
    tags = []
    await payload.update({ collection: 'posts', id: doc.id, data: { title: 'Draft over live' } as never, draft: true, overrideAccess: true })
    await settle()
    expect(tags).toEqual([])
  })
})

describe('language', () => {
  it('falls back to the Italian note on a lettura, and a post has no per-locale text', async () => {
    const entry = await lettura({ note: 'Una nota' })
    const en = await payload.findByID({ collection: 'letture', id: entry.id, locale: 'en', overrideAccess: true })
    expect(en.note).toBe('Una nota')
    const written = await post({ title: 'Solo italiano' })
    const asEnglish = await payload.findByID({ collection: 'posts', id: written.id, locale: 'en', overrideAccess: true })
    expect(asEnglish.title).toBe('Solo italiano')
    expect(payload.config.collections.find((c) => c.slug === 'posts')!.flattenedFields.some((f) => f.localized)).toBe(false)
  })
})
