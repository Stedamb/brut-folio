import { describe, expect, it, vi } from 'vitest';
import type { Image, Letture, Post, Profile, Project, Video, VideoEntry, Website } from '@repo/shared';
import {
  letturaItem,
  mapLettura,
  mapPost,
  mapProfile,
  mapProject,
  mapVideoEntry,
  mapWebsite,
  postItem,
  projectItem,
  safeUrl,
  videoEntryItem,
  websiteItem,
} from '../src/lib/mappers';
import { getLetture, getPost, getProject, getVideoEntry, getWebsite } from '../src/lib/payload';

const CMS = 'http://cms.test';
const ctx = { cmsUrl: CMS };

const size = (width: number, name = `w${width}`) => ({ url: `/api/images/file/p-${name}.webp`, width, height: Math.round(width * 0.66) });

const image = (over: Partial<Image> = {}): Image => ({
  id: 1,
  alt: 'Una torre',
  url: '/api/images/file/p.jpg',
  focalX: 30,
  focalY: 70,
  sizes: { w640: size(640), w1280: size(1280), w1920: size(1920), w2560: size(2560) },
  createdAt: '',
  updatedAt: '',
  ...over,
});

const video = (over: Partial<Video> = {}): Video => ({
  id: 5,
  title: 'Clip',
  url: '/api/videos/file/clip.mp4',
  mimeType: 'video/mp4',
  poster: image({ id: 9 }),
  createdAt: '',
  updatedAt: '',
  ...over,
});

const project = (over: Partial<Project> = {}): Project => ({
  id: 3,
  slug: 'mixed',
  title: 'Misto',
  client: 'Cliente',
  role: 'Ruolo',
  date: '2024',
  sortDate: '2024-05-01T00:00:00.000Z',
  preview: 'Anteprima',
  description: 'Descrizione',
  items: [
    { blockType: 'photo', image: image(), caption: 'Didascalia' },
    { blockType: 'video', video: video() },
    { blockType: 'photo', image: image({ id: 2, alt: 'Altra' }) },
  ],
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('mapProject', () => {
  it('maps mixed items in order and takes the cover from the first one', () => {
    const mapped = mapProject(project(), ctx);
    expect(mapped.items.map((item) => item.kind)).toEqual(['photo', 'video', 'photo']);
    expect(mapped.cover).toBe(mapped.items[0]);
    expect(mapped.title).toBe('Misto');
    const first = mapped.items[0];
    expect(first.kind === 'photo' && first.caption).toBe('Didascalia');
  });

  it('makes a video cover when the first item is a video', () => {
    const mapped = mapProject(
      project({ items: [{ blockType: 'video', video: video() }, { blockType: 'photo', image: image() }] }),
      ctx,
    );
    expect(mapped.cover?.kind).toBe('video');
  });

  it('skips items whose media was not populated', () => {
    const mapped = mapProject(project({ items: [{ blockType: 'photo', image: 42 }, { blockType: 'video', video: video() }] }), ctx);
    expect(mapped.items).toHaveLength(1);
    expect(mapped.cover?.kind).toBe('video');
  });

  it('emits the WebM source before the MP4 one when both exist', () => {
    const webm = video({ id: 6, url: '/api/videos/file/clip.webm', mimeType: 'video/webm', poster: null });
    const mapped = mapProject(project({ items: [{ blockType: 'video', video: video({ webm }) }] }), ctx);
    const item = mapped.items[0];
    if (item.kind !== 'video') throw new Error('expected a video');
    expect(item.sources).toEqual([
      { src: `${CMS}/api/videos/file/clip.webm`, type: 'video/webm' },
      { src: `${CMS}/api/videos/file/clip.mp4`, type: 'video/mp4' },
    ]);
    expect(item.poster).toContain(`${CMS}/api/images/file/`);
  });

  it('emits only the MP4 source when there is no WebM', () => {
    const mapped = mapProject(project({ items: [{ blockType: 'video', video: video({ webm: null }) }] }), ctx);
    const item = mapped.items[0];
    if (item.kind !== 'video') throw new Error('expected a video');
    expect(item.sources).toEqual([{ src: `${CMS}/api/videos/file/clip.mp4`, type: 'video/mp4' }]);
  });

  it('emits a srcset with every generated size and the focal point as object-position', () => {
    const item = mapProject(project(), ctx).items[0];
    if (item.kind !== 'photo') throw new Error('expected a photo');
    expect(item.srcset.split(', ')).toEqual([
      `${CMS}/api/images/file/p-w640.webp 640w`,
      `${CMS}/api/images/file/p-w1280.webp 1280w`,
      `${CMS}/api/images/file/p-w1920.webp 1920w`,
      `${CMS}/api/images/file/p-w2560.webp 2560w`,
    ]);
    expect(item.objectPosition).toBe('30% 70%');
    expect(item.alt).toBe('Una torre');
  });

  it('centres the image and skips ungenerated sizes when there is no focal point', () => {
    const item = mapProject(
      project({ items: [{ blockType: 'photo', image: image({ focalX: null, focalY: null, sizes: { w640: size(640), w1280: { url: null } } }) }] }),
      ctx,
    ).items[0];
    if (item.kind !== 'photo') throw new Error('expected a photo');
    expect(item.objectPosition).toBe('50% 50%');
    expect(item.srcset).toBe(`${CMS}/api/images/file/p-w640.webp 640w`);
  });

  it('lists a file once when small originals make several sizes identical', () => {
    const same = { url: '/api/images/file/p-1600.webp', width: 1600 };
    const item = mapProject(
      project({ items: [{ blockType: 'photo', image: image({ sizes: { w640: size(640), w1920: same, w2560: same } }) }] }),
      ctx,
    ).items[0];
    if (item.kind !== 'photo') throw new Error('expected a photo');
    expect(item.srcset.split(', ')).toHaveLength(2);
  });

  it('keeps absolute media URLs untouched', () => {
    const abs = 'https://blob.example/a.jpg';
    const item = mapProject(project({ items: [{ blockType: 'photo', image: image({ url: abs, sizes: {} }) }] }), ctx).items[0];
    if (item.kind !== 'photo') throw new Error('expected a photo');
    expect(item.src).toBe(abs);
  });

  it('renders the Italian description when the CMS answers an English request with the fallback', () => {
    // With fallback: true Payload fills the missing English field with the Italian text.
    const fallback = project({ description: 'Descrizione italiana' });
    expect(mapProject(fallback, ctx).description).toBe('Descrizione italiana');
  });

  it('drops an external link with a javascript: scheme and keeps http(s)', () => {
    expect(mapProject(project({ externalLink: { label: 'x', href: 'javascript:alert(1)' } }), ctx).externalLink).toBeUndefined();
    expect(mapProject(project({ externalLink: { label: 'Sito', href: 'https://example.com/a' } }), ctx).externalLink).toEqual({
      label: 'Sito',
      href: 'https://example.com/a',
    });
  });
});

describe('safeUrl', () => {
  it.each([
    ['https://example.com', 'https://example.com/'],
    ['http://example.com/x', 'http://example.com/x'],
    ['mailto:a@b.it', 'mailto:a@b.it'],
  ])('allows %s', (input, output) => expect(safeUrl(input)).toBe(output));

  it.each(['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'data:text/html,x', 'vbscript:x', 'tel:+39', '/relative', '', null, undefined])(
    'drops %s',
    (input) => expect(safeUrl(input as string)).toBeUndefined(),
  );
});

describe('mapProfile', () => {
  const profile = (over: Partial<Profile> = {}): Profile => ({
    id: 1,
    name: 'Ada',
    role: 'Fotografa',
    bio: 'Bio',
    photo: image(),
    hero: { relationTo: 'videos', value: video() },
    clients: [{ name: 'A' }, { name: 'B' }],
    contact: { email: 'ada@example.com', phone: '+39 000 111 2222', instagram: 'javascript:alert(1)' },
    ...over,
  });

  it('maps the profile, builds contact hrefs and drops unsafe links', () => {
    const mapped = mapProfile(profile(), ctx);
    expect(mapped.clients).toEqual(['A', 'B']);
    expect(mapped.hero?.kind).toBe('video');
    expect(mapped.photo?.kind).toBe('photo');
    expect(mapped.emailHref).toBe('mailto:ada@example.com');
    expect(mapped.phoneHref).toBe('tel:+390001112222');
    expect(mapped.instagram).toBeUndefined();
  });

  it('accepts an image as hero', () => {
    expect(mapProfile(profile({ hero: { relationTo: 'images', value: image() } }), ctx).hero?.kind).toBe('photo');
  });
});

describe('getProject (client)', () => {
  it('asks for the locale and returns the mapped project, Italian text included on fallback', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ docs: [project({ description: 'Descrizione italiana' })] }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const result = await getProject('mixed', 'en', { cmsUrl: CMS });
    const url = new URL((fetchMock.mock.calls[0] as unknown as [string])[0]);
    expect(url.origin).toBe(CMS);
    expect(url.pathname).toBe('/api/projects');
    expect(url.searchParams.get('locale')).toBe('en');
    expect(url.searchParams.get('where[slug][equals]')).toBe('mixed');
    expect(result?.description).toBe('Descrizione italiana');
    vi.unstubAllGlobals();
  });

  it('returns null for an unknown slug', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ docs: [] })));
    expect(await getProject('nope', 'it', { cmsUrl: CMS })).toBeNull();
    vi.unstubAllGlobals();
  });
});

const videoEntry = (over: Partial<VideoEntry> = {}): VideoEntry => ({
  id: 11,
  title: 'Mare',
  slug: 'mare',
  sortDate: '2025-07-01T00:00:00.000Z',
  place: 'Sardegna',
  description: 'Onde',
  source: 'upload',
  file: video({ poster: image({ id: 20 }) }),
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('mapVideoEntry', () => {
  it('maps an uploaded file with its poster and media tags', () => {
    const mapped = mapVideoEntry(videoEntry(), ctx);
    expect(mapped).toMatchObject({ title: 'Mare', place: 'Sardegna', source: 'upload' });
    expect(mapped.video?.sources.map((source) => source.type)).toEqual(['video/mp4']);
    expect(mapped.embed).toBeUndefined();
    expect(mapped.poster?.src).toContain('p-w1280.webp');
    expect(mapped.tags).toContain('media:videos:5');
    expect(mapped.tags).toContain('media:images:20');
  });

  it('maps an embed to a validated iframe address and takes the poster from the entry', () => {
    const mapped = mapVideoEntry(
      videoEntry({ source: 'embed', file: null, embedUrl: 'https://youtu.be/dQw4w9WgXcQ?si=x', poster: image({ id: 21 }) }),
      ctx,
    );
    expect(mapped.video).toBeUndefined();
    expect(mapped.embed?.src).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(mapped.poster?.tags).toEqual(['media:images:21']);
  });

  it('shows no player for an embed whose link is not a supported video', () => {
    const mapped = mapVideoEntry(videoEntry({ source: 'embed', file: null, embedUrl: 'https://evil.example/x', poster: image() }), ctx);
    expect(mapped.embed).toBeUndefined();
  });
});

const website = (over: Partial<Website> = {}): Website => ({
  id: 12,
  title: 'Sito',
  slug: 'sito',
  sortDate: '2024-01-01T00:00:00.000Z',
  period: '2023-2024',
  kind: 'client',
  summary: 'Una riga',
  url: 'https://example.com',
  repository: 'javascript:alert(1)',
  cover: image({ id: 30 }),
  stack: ['Astro', 'Payload'],
  challenge: 'Sfida',
  approach: [{ title: 'Scelta', body: 'Perche' }],
  outcome: 'Esito',
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('mapWebsite', () => {
  it('maps the case study, keeps safe links only and collects the cover tag', () => {
    const mapped = mapWebsite(website(), ctx);
    expect(mapped).toMatchObject({ title: 'Sito', period: '2023-2024', kind: 'client', stack: ['Astro', 'Payload'], url: 'https://example.com/' });
    expect(mapped.approach).toEqual([{ title: 'Scelta', body: 'Perche' }]);
    expect(mapped.repository).toBeUndefined();
    expect(mapped.tags).toEqual(['media:images:30']);
  });

  it('tolerates a website with only the required fields', () => {
    const mapped = mapWebsite(website({ cover: null, stack: null, approach: null, summary: null, challenge: null, outcome: null, period: null }), ctx);
    expect(mapped).toMatchObject({ stack: [], approach: [], summary: '', tags: [] });
    expect(mapped.cover).toBeUndefined();
  });
});

const lexical = (...texts: string[]) =>
  ({
    root: {
      type: 'root',
      version: 1,
      direction: 'ltr',
      format: '',
      indent: 0,
      children: texts.map((value) => ({
        type: 'paragraph',
        version: 1,
        direction: 'ltr',
        format: '',
        indent: 0,
        children: [{ type: 'text', text: value, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }],
      })),
    },
  }) as Post['body'];

const post = (over: Partial<Post> = {}): Post => ({
  id: 13,
  title: 'Su meditazioni',
  slug: 'su-meditazioni',
  sortDate: '2025-02-01T00:00:00.000Z',
  language: 'it',
  excerpt: 'Un estratto',
  cover: image({ id: 40 }),
  body: lexical('Primo paragrafo'),
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('mapPost', () => {
  it('renders the body and collects the cover tag', () => {
    const mapped = mapPost(post(), ctx, 'it');
    expect(mapped.bodyHtml).toContain('<p>Primo paragrafo</p>');
    expect(mapped.tags).toEqual(['media:images:40']);
  });

  it('carries the language tag for an Italian post on the English site, and not on the Italian one', () => {
    expect(mapPost(post({ language: 'it' }), ctx, 'en')).toMatchObject({ language: 'it', otherLanguage: true });
    expect(mapPost(post({ language: 'it' }), ctx, 'it')).toMatchObject({ language: 'it', otherLanguage: false });
    expect(mapPost(post({ language: 'en' }), ctx, 'it').otherLanguage).toBe(true);
  });
});

const lettura = (over: Partial<Letture> = {}): Letture => ({
  id: 14,
  title: 'Life Is Short',
  slug: 'life-is-short',
  sortDate: '2025-03-01T00:00:00.000Z',
  author: 'Paul Graham',
  url: 'https://paulgraham.com/vb.html',
  note: 'Perche conta',
  createdAt: '',
  updatedAt: '',
  ...over,
});

describe('mapLettura', () => {
  it('maps title, author, note and link, and drops an unsafe link', () => {
    expect(mapLettura(lettura())).toMatchObject({ author: 'Paul Graham', note: 'Perche conta', url: 'https://paulgraham.com/vb.html' });
    expect(mapLettura(lettura({ url: 'javascript:alert(1)', note: null })).url).toBeUndefined();
    expect(mapLettura(lettura({ note: null })).note).toBe('');
  });
});

describe('feed items', () => {
  it('link each kind to its page in the page language, and Letture to the original', () => {
    expect(projectItem(mapProject(project(), ctx), 'en').href).toBe('/en/photos/mixed');
    expect(videoEntryItem(mapVideoEntry(videoEntry(), ctx), 'it').href).toBe('/video/mare');
    expect(websiteItem(mapWebsite(website(), ctx), 'en').href).toBe('/en/websites/sito');
    expect(postItem(mapPost(post(), ctx, 'en'), 'en')).toMatchObject({ href: '/en/blog/su-meditazioni', language: 'it', otherLanguage: true });
    const lettura = letturaItem(mapLettura({ id: 1, slug: 'x', title: 'T', sortDate: '', author: 'A', url: 'https://example.com/x', createdAt: '', updatedAt: '' }));
    expect(lettura).toMatchObject({ href: 'https://example.com/x', external: true, meta: 'A' });
  });

  it('use the first photo of a series as the cover and none when the series starts with a clip', () => {
    expect(projectItem(mapProject(project(), ctx), 'it').cover?.kind).toBe('photo');
    const clipFirst = project({ items: [{ blockType: 'video', video: video() }] });
    expect(projectItem(mapProject(clipFirst, ctx), 'it').cover).toBeUndefined();
  });
});

describe('kind getters (client)', () => {
  const stub = (docs: unknown[]) => {
    const fetchMock = vi.fn(async () => Response.json({ docs }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const urlOf = (fetchMock: ReturnType<typeof stub>) => new URL((fetchMock.mock.calls[0] as unknown as [string])[0]);

  it('map a found document and ask for the right collection and slug', async () => {
    const fetchMock = stub([website()]);
    const result = await getWebsite('sito', 'en', { cmsUrl: CMS });
    expect(urlOf(fetchMock).pathname).toBe('/api/websites');
    expect(urlOf(fetchMock).searchParams.get('where[slug][equals]')).toBe('sito');
    expect(result?.title).toBe('Sito');
    vi.unstubAllGlobals();
  });

  it('return null for a missing document of every kind', async () => {
    stub([]);
    expect(await getVideoEntry('x', 'it', { cmsUrl: CMS })).toBeNull();
    expect(await getWebsite('x', 'it', { cmsUrl: CMS })).toBeNull();
    expect(await getPost('x', 'it', { cmsUrl: CMS })).toBeNull();
    vi.unstubAllGlobals();
  });

  it('list the newest first and honour the limit', async () => {
    const fetchMock = stub([lettura()]);
    await getLetture('it', { limit: 12 }, { cmsUrl: CMS });
    expect(urlOf(fetchMock).pathname).toBe('/api/letture');
    expect(urlOf(fetchMock).searchParams.get('sort')).toBe('-sortDate');
    expect(urlOf(fetchMock).searchParams.get('limit')).toBe('12');
    vi.unstubAllGlobals();
  });
});
