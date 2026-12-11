import { docTag } from '@repo/shared/cache-tags';
import type { Locale } from './i18n';
import { letturaItem, postItem, projectItem, videoEntryItem, websiteItem, type FeedItem, type MapContext } from './mappers';
import { getLetture, getPosts, getProjects, getVideoEntries, getWebsites } from './payload';

// The homepage feed is assembled here, not stored: each kind is asked for its newest FEED_SIZE
// published entries, so the newest FEED_SIZE of all of them is guaranteed to be among the results.

/** How many items the homepage shows, and how many each kind is asked for. */
export const FEED_SIZE = 12;

export interface Feed {
  items: FeedItem[];
  /** Document and media tags of the shown items, for the cache tags of the homepage. */
  tags: string[];
}

export async function getFeed(locale: Locale, ctx?: MapContext): Promise<Feed> {
  const limit = { limit: FEED_SIZE };
  const [projects, videos, websites, posts, letture] = await Promise.all([
    getProjects(locale, limit, ctx),
    getVideoEntries(locale, limit, ctx),
    getWebsites(locale, limit, ctx),
    getPosts(locale, limit, ctx),
    getLetture(locale, limit, ctx),
  ]);
  const items = [
    ...projects.map((project) => projectItem(project, locale)),
    ...videos.map((video) => videoEntryItem(video, locale)),
    ...websites.map((website) => websiteItem(website, locale)),
    ...posts.map((post) => postItem(post, locale)),
    ...letture.map(letturaItem),
  ]
    // Dates are ISO timestamps, so comparing them as text orders them. The sort is stable: ties keep the kind order above.
    .sort((a, b) => b.sortDate.localeCompare(a.sortDate))
    .slice(0, FEED_SIZE);
  return { items, tags: items.flatMap((item) => [docTag(item.kind, item.id), ...item.tags]) };
}
