import { afterEach, describe, expect, it, vi } from 'vitest';
import { cachePage, pageTags } from '../src/lib/cache';
import { FEED_SIZE, getFeed } from '../src/lib/feed';

const ctx = { cmsUrl: 'http://cms.test' };

// A stand-in for the CMS list endpoints: it answers `limit` and `-sortDate` the way Payload does, so the
// tests exercise what the feed really asks for.
const COLLECTIONS = ['projects', 'video-entries', 'websites', 'posts', 'letture'] as const;
type Collection = (typeof COLLECTIONS)[number];

const day = (offset: number) => new Date(Date.UTC(2026, 0, 1) + offset * 86_400_000).toISOString();

const doc = (collection: Collection, id: number, sortDate: string) => {
  const base = { id, slug: `${collection}-${id}`, title: `${collection} ${id}`, sortDate, createdAt: '', updatedAt: '' };
  switch (collection) {
    case 'projects':
      return { ...base, client: 'C', items: [] };
    case 'video-entries':
      return { ...base, source: 'embed', embedUrl: 'https://youtu.be/dQw4w9WgXcQ' };
    case 'websites':
      return { ...base, kind: 'personal', url: 'https://example.com' };
    case 'posts':
      return { ...base, language: 'it', body: { root: { type: 'root', children: [], direction: null, format: '', indent: 0, version: 1 } } };
    case 'letture':
      return { ...base, author: 'A', url: 'https://example.com/x' };
  }
};

const serve = (data: Partial<Record<Collection, { id: number; sortDate: string }[]>>) => {
  const requests: URL[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: URL) => {
      requests.push(input);
      const collection = input.pathname.replace('/api/', '') as Collection;
      const docs = [...(data[collection] ?? [])].sort((a, b) => b.sortDate.localeCompare(a.sortDate));
      return Response.json({ docs: docs.slice(0, Number(input.searchParams.get('limit'))).map((d) => doc(collection, d.id, d.sortDate)) });
    }),
  );
  return requests;
};

afterEach(() => vi.unstubAllGlobals());

describe('getFeed', () => {
  it('merges all five kinds newest first', async () => {
    serve({
      projects: [{ id: 1, sortDate: day(1) }],
      'video-entries': [{ id: 1, sortDate: day(5) }],
      websites: [{ id: 1, sortDate: day(9) }],
      posts: [{ id: 1, sortDate: day(3) }],
      letture: [{ id: 1, sortDate: day(7) }],
    });
    const { items } = await getFeed('it', ctx);
    expect(items.map((item) => item.kind)).toEqual(['websites', 'letture', 'video-entries', 'posts', 'projects']);
  });

  it('asks each kind for the newest FEED_SIZE published entries only', async () => {
    const requests = serve({});
    await getFeed('it', ctx);
    expect(requests.map((url) => url.pathname).sort()).toEqual(COLLECTIONS.map((collection) => `/api/${collection}`).sort());
    for (const url of requests) {
      expect(url.searchParams.get('limit')).toBe(String(FEED_SIZE));
      expect(url.searchParams.get('sort')).toBe('-sortDate');
    }
  });

  it('caps the feed at FEED_SIZE, so a kind with newer entries pushes older items of other kinds out, with no duplicates', async () => {
    const videos = Array.from({ length: FEED_SIZE + 3 }, (_, index) => ({ id: index + 1, sortDate: day(100 + index) }));
    serve({ 'video-entries': videos, websites: [{ id: 1, sortDate: day(1) }], posts: [{ id: 1, sortDate: day(2) }] });
    const { items } = await getFeed('it', ctx);
    expect(items).toHaveLength(FEED_SIZE);
    expect(items.every((item) => item.kind === 'video-entries')).toBe(true);
    expect(new Set(items.map((item) => `${item.kind}:${item.id}`)).size).toBe(FEED_SIZE);
    expect(items[0].id).toBe(FEED_SIZE + 3);
  });

  it('keeps entries of different kinds that share an id', async () => {
    serve({ websites: [{ id: 1, sortDate: day(2) }], posts: [{ id: 1, sortDate: day(1) }] });
    const { items } = await getFeed('it', ctx);
    expect(items.map((item) => `${item.kind}:${item.id}`)).toEqual(['websites:1', 'posts:1']);
  });

  it('leaves out a kind with nothing published, and is empty for an empty archive', async () => {
    serve({ websites: [{ id: 1, sortDate: day(1) }] });
    expect((await getFeed('it', ctx)).items.map((item) => item.kind)).toEqual(['websites']);
    serve({});
    expect(await getFeed('en', ctx)).toEqual({ items: [], tags: [] });
  });

  it('links each item in the requested language', async () => {
    serve({ websites: [{ id: 3, sortDate: day(1) }], letture: [{ id: 4, sortDate: day(0) }] });
    const { items } = await getFeed('en', ctx);
    expect(items.map((item) => item.href)).toEqual(['/en/websites/websites-3', 'https://example.com/x']);
  });

  it('returns the document tag of every shown item, and none for items that dropped out', async () => {
    const videos = Array.from({ length: FEED_SIZE }, (_, index) => ({ id: index + 1, sortDate: day(100 + index) }));
    serve({ 'video-entries': videos, websites: [{ id: 7, sortDate: day(1) }], letture: [{ id: 8, sortDate: day(200) }] });
    const { tags } = await getFeed('it', ctx);
    expect(tags).toContain('letture:8');
    expect(tags).toContain(`video-entries:${FEED_SIZE - 1}`);
    expect(tags).not.toContain('websites:7');
    expect(tags).not.toContain('video-entries:1');
  });

  it('gives the homepage the feed tag and the tags of every shown item, the way the page declares them', async () => {
    serve({ websites: [{ id: 7, sortDate: day(1) }], posts: [{ id: 2, sortDate: day(2) }] });
    const feed = await getFeed('it', ctx);
    const set = vi.fn();
    cachePage({ set }, [...pageTags.home('it'), ...feed.tags]);
    expect(set.mock.calls[0][0].tags).toEqual(expect.arrayContaining(['feed', 'websites:7', 'posts:2', 'locale:it']));
  });
});
