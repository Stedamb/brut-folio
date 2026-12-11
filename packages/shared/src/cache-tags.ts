// The cache-tag vocabulary shared by `web` (declares tags on pages) and `cms` (purges them).
// Tags use document ids, not slugs, so a slug change still purges the old URL.
// Tags never contain a comma: Vercel's `Vercel-Cache-Tag` header is comma-separated.

type Id = number | string

export type MediaCollection = 'images' | 'videos'

// The five kinds of work. Their ids live in separate tables, so a bare id is ambiguous.
export type ContentCollection = 'projects' | 'video-entries' | 'websites' | 'posts' | 'letture'

/** The homepage feed, which mixes every content kind. Carried by the homepage only. */
export const FEED_TAG = 'feed'
/** Profile and everything in the shared page layout. Carried by every page. */
export const LAYOUT_TAG = 'layout'

/** One document of a content kind, for example `websites:4`. */
export const docTag = (collection: ContentCollection, id: Id) => `${collection}:${id}`
/** A kind's section list, for example `list:websites`. Carried by that list page only. */
export const listTag = (collection: ContentCollection) => `list:${collection}`
// Images and videos are separate tables, so their ids can collide.
export const mediaTag = (collection: MediaCollection, id: Id) => `media:${collection}:${id}`
export const localeTag = (locale: string) => `locale:${locale}`
