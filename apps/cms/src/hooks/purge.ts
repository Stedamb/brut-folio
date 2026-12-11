import { waitUntil } from '@vercel/functions'
import { FEED_TAG, LAYOUT_TAG, docTag, listTag, mediaTag, type ContentCollection, type MediaCollection } from '@repo/shared/cache-tags'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionSlug,
  GlobalAfterChangeHook,
  Payload,
  PayloadRequest,
} from 'payload'

// Cache purge hooks. Only transitions that change public content purge: a document
// published, republished, unpublished or deleted; media changed or deleted; the profile
// published. Draft saves and autosaves never do. The call goes to web's /api/revalidate after
// the save has returned, and a failed call is logged, never thrown into the editor's save.

const TIMEOUT_MS = 5000

const unique = (tags: string[]) => [...new Set(tags)]

// Also used by the import script, which has to await the purge itself. Resolves to whether the
// purge went through; the hooks ignore the result.
export async function send(payload: Payload, tags: string[]): Promise<boolean> {
  const base = process.env.WEB_URL
  const secret = process.env.REVALIDATE_SECRET
  if (!base || !secret) {
    payload.logger.warn({ msg: 'Cache purge skipped: WEB_URL or REVALIDATE_SECRET is not set', tags })
    return false
  }
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  try {
    const response = await fetch(new URL('/api/revalidate', base), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${secret}`,
        ...(bypass ? { 'x-vercel-protection-bypass': bypass } : {}),
      },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) payload.logger.error({ msg: `Cache purge was refused with status ${response.status}`, tags })
    return response.ok
  } catch (err) {
    payload.logger.error({ err, msg: 'Cache purge failed', tags })
    return false
  }
}

// Runs after the response. `waitUntil` keeps the serverless function alive until the call
// settles; off Vercel it does nothing and the promise simply runs on.
function purge(req: PayloadRequest, tags: string[]) {
  waitUntil(send(req.payload, unique(tags)))
}

// The published document as it was before this save, keyed by request and then by
// `collection:id`. Payload doesn't carry `context` from beforeChange to afterChange here, but
// the request is the same object. Ids are only unique within a table, so the collection is
// part of the key.
type Doc = { id: number | string; _status?: 'draft' | 'published' | null }
const publishedBefore = new WeakMap<PayloadRequest, Map<string, Doc | null>>()
const keyOf = (collection: ContentCollection, id: number | string) => `${collection}:${id}`

// A document's pages: its own, its section list, and the homepage feed. Every kind shows up
// in the feed, so no kind needs to know which items the feed currently holds.
const docTags = (collection: ContentCollection, ...states: (Partial<Doc> | null | undefined)[]) => [
  ...states.flatMap((doc) => (doc?.id === undefined ? [] : [docTag(collection, doc.id)])),
  listTag(collection),
  FEED_TAG,
]

async function publishedDoc(req: PayloadRequest, collection: ContentCollection, id: number | string): Promise<Doc | null> {
  const { docs } = await req.payload.find({
    collection: collection as CollectionSlug,
    where: { id: { equals: id } },
    draft: false,
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req,
  })
  const doc = docs[0] as Doc | undefined
  return doc?._status === 'published' ? doc : null
}

// One set of purge hooks per content collection.
export function purgeHooks(collection: ContentCollection) {
  // `previousDoc` is the latest version, which may be an unpublished draft, so it can't say
  // whether the document was live. Reading the published document before the save can.
  const capture: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
    const id = originalDoc?.id
    if (id !== undefined) {
      const byKey = publishedBefore.get(req) ?? new Map()
      byKey.set(keyOf(collection, id), await publishedDoc(req, collection, id))
      publishedBefore.set(req, byKey)
    }
    return data
  }

  const change: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
    const before = publishedBefore.get(req)?.get(keyOf(collection, doc.id)) ?? null
    // Payload reports a draft save over a published document like an unpublish, so check
    // whether a published version is still live.
    const changesPublicContent =
      doc._status === 'published' || (before !== null && (await publishedDoc(req, collection, doc.id)) === null)
    if (changesPublicContent) purge(req, docTags(collection, doc, previousDoc, before))
    return doc
  }

  const remove: CollectionAfterDeleteHook = ({ doc, req }) => {
    purge(req, docTags(collection, doc))
    return doc
  }

  return { capture, change, remove }
}

const mediaTags = (collection: MediaCollection, id: number | string) => [mediaTag(collection, id)]

export const purgeMediaChange =
  (collection: MediaCollection): CollectionAfterChangeHook =>
  ({ doc, operation, req }) => {
    // A new upload isn't on any page yet.
    if (operation === 'update') purge(req, mediaTags(collection, doc.id))
    return doc
  }

export const purgeMediaDelete =
  (collection: MediaCollection): CollectionAfterDeleteHook =>
  ({ doc, req }) => {
    purge(req, mediaTags(collection, doc.id))
    return doc
  }

// The profile feeds every page's layout.
export const purgeProfileChange: GlobalAfterChangeHook = ({ doc, req }) => {
  if (doc._status === 'published') purge(req, [LAYOUT_TAG])
  return doc
}
