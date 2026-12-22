import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import config from '../astro.config.mjs';
import Navbar from '../src/components/Navbar.astro';
import Contact from '../src/components/Contact.astro';
import FeedSection from '../src/components/sections/FeedSection.astro';
import NavSection from '../src/components/sections/NavSection.astro';
import HomeView from '../src/views/HomeView.astro';
import InfoTitle from '../src/components/Title.astro';
import NotFound from '../src/components/NotFound.astro';
import Project from '../src/components/Project.astro';
import EmbedFacade from '../src/components/EmbedFacade.astro';
import VideoPlayer from '../src/components/VideoPlayer.astro';
import LettureListView from '../src/views/LettureListView.astro';
import PhotoSeriesListView from '../src/views/PhotoSeriesListView.astro';
import PostListView from '../src/views/PostListView.astro';
import PostPage from '../src/views/PostView.astro';
import VideoListView from '../src/views/VideoListView.astro';
import VideoPage from '../src/views/VideoView.astro';
import WebsiteListView from '../src/views/WebsiteListView.astro';
import WebsitePage from '../src/views/WebsiteView.astro';
import { embedFor } from '../src/lib/embed';
import type { FeedItem, LetturaView, PhotoItem, PostView, ProfileView, ProjectView, VideoEntryView, WebsiteView } from '../src/lib/mappers';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const profile: ProfileView = {
  name: 'Ada',
  role: 'Fotografa',
  bio: 'Bio',
  clients: [],
  email: 'ada@example.com',
  emailHref: 'mailto:ada@example.com',
  phone: '+39 000',
  phoneHref: 'tel:+39000',
  instagram: 'https://www.instagram.com/',
  photo: { kind: 'photo', src: 'http://cms/p.jpg', srcset: '', alt: '', objectPosition: '50% 50%', tags: [] },
};

const ITALIAN_ONLY = ['Scrivimi', 'Chiama', 'Telefono', 'Scopri di più', 'Chiudi', 'Contatti', 'Contattami', 'Ritratto di', 'Torna'];

const render = async (component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown>, path?: string) =>
  (await AstroContainer.create()).renderToString(component, { props, ...(path ? { request: new Request(`http://localhost:4321${path}`) } : {}) });

describe('English pages', () => {
  it('render English nav, contact and section labels with no Italian interface string', async () => {
    const html = (
      await Promise.all([
        render(Navbar, { name: 'Ada', locale: 'en', pathname: '/en/info' }),
        render(Contact, { profile, locale: 'en' }),
        render(NavSection, { locale: 'en' }),
        render(NotFound, { locale: 'en' }),
      ])
    ).join('\n');
    for (const word of ITALIAN_ONLY) expect(html).not.toContain(word);
    for (const word of ['Write to me', 'Call', 'Phone', 'Get in touch', 'Portrait of Ada', 'This page does not exist']) {
      expect(html).toContain(word);
    }
    for (const href of ['/en/photos', '/en/videos', '/en/websites', '/en/blog', '/en/reading', '/en/lab', '/en/info']) {
      expect(html).toContain(`href="${href}"`);
    }
  });

  it('render Italian labels on the Italian pages', async () => {
    const html = (await render(Contact, { profile, locale: 'it' })) + (await render(NavSection, { locale: 'it' }));
    for (const word of ['Scrivimi', 'Chiama', 'Telefono', 'Contattami', 'Ritratto di Ada']) {
      expect(html).toContain(word);
    }
    expect(html).not.toContain('href="/portfolio"');
  });
});

describe('navbar', () => {
  it('renders the five sections, Lab, Info and the language switch in both locales', async () => {
    const it = await render(Navbar, { name: 'Ada', locale: 'it', pathname: '/' });
    for (const href of ['/foto', '/video', '/siti', '/blog', '/letture', '/lab', '/info', '/en']) expect(it).toContain(`href="${href}"`);
    for (const label of ['Foto', 'Video', 'Siti', 'Blog', 'Letture']) expect(it).toContain(`>${label}<`);
    const en = await render(Navbar, { name: 'Ada', locale: 'en', pathname: '/en' });
    for (const href of ['/en/photos', '/en/videos', '/en/websites', '/en/blog', '/en/reading', '/en/lab', '/en/info']) {
      expect(en).toContain(`href="${href}"`);
    }
    for (const label of ['Photos', 'Videos', 'Websites', 'Blog', 'Reading']) expect(en).toContain(`>${label}<`);
    expect(en).toContain('>IT<');
  });

  it('collapses into a details menu with a named toggle that works without scripts', async () => {
    const html = await render(Navbar, { name: 'Ada', locale: 'en', pathname: '/en' });
    expect(html).toContain('<details');
    expect(html).toMatch(/<summary[^>]*aria-label="Menu"/);
    // The language switch is reachable inside the menu on small screens.
    const menu = html.slice(html.indexOf('<details'), html.indexOf('</details>'));
    expect(menu).toContain('href="/"');
    expect(menu).toContain('href="/en/photos"');
  });

  it('links a section page to its other-language twin', async () => {
    const it = await render(Navbar, { name: 'Ada', locale: 'it', pathname: '/foto/x' });
    expect(it).toContain('href="/en/photos/x"');
    expect(it).toContain('>EN<');
    const en = await render(Navbar, { name: 'Ada', locale: 'en', pathname: '/en/photos/x' });
    expect(en).toContain('href="/foto/x"');
    expect(en).toContain('>IT<');
  });
});

describe('homepage feed', () => {
  const cover: PhotoItem = { kind: 'photo', src: 'http://cms/c.jpg', srcset: '', alt: 'Cover', objectPosition: '50% 50%', tags: [] };
  const base = { id: 1, sortDate: '2026-12-11T00:00:00.000Z', external: false, tags: [] };
  const items: FeedItem[] = [
    { ...base, kind: 'websites', title: 'Site', href: '/siti/site', cover },
    { ...base, kind: 'posts', title: 'Post', href: '/blog/post', language: 'en', otherLanguage: true },
    { ...base, kind: 'letture', title: 'Essay', href: 'https://example.com/essay', external: true, meta: 'Author' },
    { ...base, kind: 'letture', title: 'Unlinked', external: true },
  ];

  it('draws every kind as a bordered card, with alternating covers and no placeholder', async () => {
    const html = await render(FeedSection, { items, locale: 'it' });
    const blocks = html.split('<article').slice(1);
    expect(blocks).toHaveLength(4);
    for (const block of blocks) expect(block).toContain('Staggered');
    expect(blocks[0]).toContain('src="http://cms/c.jpg"');
    expect(blocks[0]).toContain('lg:left-0');
    expect(blocks[0]).toContain('Sito');
    expect(blocks[0]).toContain('11 dic 2026');
    expect(blocks[1]).not.toContain('http://cms/c.jpg');
    expect(blocks[1]).toContain('lang="en"');
    expect(blocks[1]).toContain('aria-label="Inglese"');
  });

  it('links Letture to the original in a new tab, and omits the link when there is none', async () => {
    const blocks = (await render(FeedSection, { items, locale: 'it' })).split('<article').slice(1);
    expect(blocks[2]).toMatch(/<a[^>]*href="https:\/\/example.com\/essay"[^>]*target="_blank"[^>]*rel="noopener"/);
    expect(blocks[2]).toContain('Leggi l');
    expect(blocks[3]).not.toContain('<a');
  });

  it('plays the video of a photo series that opens with one', async () => {
    const video = { kind: 'video' as const, sources: [{ src: 'http://cms/v.mp4', type: 'video/mp4' }], tags: [] };
    const html = await render(FeedSection, { items: [{ ...base, kind: 'projects', title: 'Clip', href: '/foto/clip', video }], locale: 'it' });
    expect(html).toContain('http://cms/v.mp4');
  });

  const video = { kind: 'video' as const, sources: [{ src: 'http://cms/v.mp4', type: 'video/mp4' }], poster: 'http://cms/v.jpg', tags: [] };

  it('tells identical links apart by the title, keeping the visible text', async () => {
    const html = await render(FeedSection, { items, locale: 'it' });
    for (const title of ['Site', 'Post']) expect(html).toMatch(new RegExp(`Scopri di più<span class="sr-only"[^>]*> ${title}</span>`));
    expect(html).toMatch(/originale<span class="sr-only"[^>]*> Essay<\/span>/);
  });

  it('makes a cover clickable without a second tab stop, and keeps Letture in a new tab', async () => {
    const [block] = (await render(FeedSection, { items, locale: 'it' })).split('<article').slice(1);
    expect(block).toMatch(/<a[^>]*href="\/siti\/site"[^>]*tabindex="-1"[^>]*aria-hidden="true"[^>]*data-cover-link/);
    const external = await render(FeedSection, { items: [{ ...items[2], cover }], locale: 'it' });
    expect(external.match(/target="_blank"/g)).toHaveLength(2);
  });

  it('names a cover video after its title and offers to play it', async () => {
    const html = await render(FeedSection, { items: [{ ...base, kind: 'projects', title: 'Clip', href: '/foto/clip', video }], locale: 'it' });
    expect(html).toMatch(/<video[^>]*aria-label="Clip"/);
    expect(html).toContain('data-cover-play');
  });

  it('loads only the first cover right away', async () => {
    const withCovers: FeedItem[] = [items[3], { ...items[0], cover }, { ...items[1], cover }];
    const html = await render(FeedSection, { items: withCovers, locale: 'it' });
    expect(html.match(/fetchpriority="high"/g)).toHaveLength(1);
    expect(html.match(/loading="eager"/g)).toHaveLength(1);
    expect(html.indexOf('loading="eager"')).toBeLessThan(html.indexOf('loading="lazy"'));
  });

  it('has one h1, no heading in navbar or footer, and no skipped level on the homepage', async () => {
    const feed: FeedItem[] = [{ ...base, kind: 'projects', title: 'Clip', href: '/foto/clip', video }];
    const html = await render(HomeView, { locale: 'it', profile: { ...profile, name: 'Ada' }, feed }, '/');
    expect(html.match(/<h\d/g)).toEqual(['<h1', '<h2', '<h2', '<h2']);
    expect(html).toMatch(/<h1 class="sr-only"[^>]*>Ada<\/h1>/);
    // A video cover can't be marked urgent: its poster is preloaded.
    expect(html).toMatch(/<link rel="preload" href="http:\/\/cms\/v.jpg" as="image" fetchpriority="high"/);
  });

  it('gives section pages their title as the h1, and leaves it plain on pages with their own', async () => {
    expect(await render(InfoTitle, { title: 'Foto' })).toContain('<h1');
    expect(await render(InfoTitle, { title: 'Post', heading: false })).not.toContain('<h1');
    const page = await render(PostPage, { locale: 'it', post: post({ otherLanguage: false }), profile }, '/blog/meditazioni');
    expect(page.match(/<h1/g)).toHaveLength(1);
  });

  it('renders nothing for an empty archive', async () => {
    expect(await render(FeedSection, { items: [], locale: 'it' })).not.toContain('<section');
  });
});

describe('redirects', () => {
  it('sends the old photo addresses permanently to the foto section, in both languages', () => {
    const redirects = config.redirects as Record<string, { status: number; destination: string }>;
    expect(redirects['/projects/[slug]']).toEqual({ status: 301, destination: '/foto/[slug]' });
    expect(redirects['/en/projects/[slug]']).toEqual({ status: 301, destination: '/en/photos/[slug]' });
    expect(redirects['/portfolio']).toEqual({ status: 301, destination: '/foto' });
    expect(redirects['/en/portfolio']).toEqual({ status: 301, destination: '/en/photos' });
  });
});

describe('gallery', () => {
  it('renders photos and videos in one ordered list with captions under photos', async () => {
    const photo = (alt: string, caption?: string) => ({ kind: 'photo' as const, src: `http://cms/${alt}.jpg`, srcset: '', alt, caption, objectPosition: '50% 50%', tags: [] });
    const video = { kind: 'video' as const, sources: [{ src: 'http://cms/v.mp4', type: 'video/mp4' }], tags: [] };
    const items = [photo('first', 'Prima'), video, photo('third')];
    const project: ProjectView = {
      id: 1, slug: 'x', title: 'X', client: 'C', role: '', date: '', sortDate: '2024-01-01T00:00:00.000Z', preview: '', description: 'D', featured: false, items, cover: items[0],
    };
    const html = await render(Project, { project, locale: 'en' });
    expect(html.indexOf('alt="first"')).toBeLessThan(html.indexOf('<video'));
    expect(html.indexOf('<video')).toBeLessThan(html.indexOf('alt="third"'));
    expect(html).toContain('<small>Prima</small>');
    expect(html.match(/data-gallery-item/g)).toHaveLength(3);
    expect(html).toContain('Close');
  });
});

// --- Section pages --------------------------------------------------------------

const poster: PhotoItem = { kind: 'photo', src: 'http://cms/poster.jpg', srcset: '', alt: '', objectPosition: '50% 50%', tags: ['media:images:9'] };

const embedVideo = (over: Partial<VideoEntryView> = {}): VideoEntryView => ({
  id: 1,
  slug: 'mare',
  title: 'Il mare',
  sortDate: '2025-07-01T00:00:00.000Z',
  description: 'Onde',
  source: 'embed',
  embed: embedFor('https://youtu.be/dQw4w9WgXcQ')!,
  poster,
  tags: [],
  ...over,
});

const post = (over: Partial<PostView> = {}): PostView => ({
  id: 2,
  slug: 'meditazioni',
  title: 'Su meditazioni',
  sortDate: '2025-02-01T00:00:00.000Z',
  language: 'it',
  otherLanguage: true,
  excerpt: 'Un estratto',
  bodyHtml: '<p>Corpo italiano</p>',
  tags: [],
  ...over,
});

describe('embed facade', () => {
  it('renders the poster and a native play button named after the video, and no iframe', async () => {
    const html = await render(EmbedFacade, { embed: embedVideo().embed, title: 'Il mare', poster, locale: 'it' });
    expect(html).toMatch(/<button[^>]*type="button"[^>]*aria-label="Riproduci Il mare"/);
    expect(html).toContain('src="http://cms/poster.jpg"');
    expect(html).not.toContain('<iframe');
    expect(html).toContain('data-embed-src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
    expect(html).toContain('data-embed-title="Il mare"');
  });

  it('offers the video on its own site to visitors without JavaScript', async () => {
    const html = await render(EmbedFacade, { embed: embedVideo().embed, title: 'Il mare', locale: 'en' });
    expect(html).toMatch(/<noscript>\s*<a[^>]*href="https:\/\/www\.youtube\.com\/watch\?v=dQw4w9WgXcQ"[^>]*>Watch on YouTube<\/a>/);
  });
});

describe('video player', () => {
  it('renders an uploaded video with controls, its poster and the WebM source first', async () => {
    const video = {
      kind: 'video' as const,
      sources: [
        { src: 'http://cms/a.webm', type: 'video/webm' },
        { src: 'http://cms/a.mp4', type: 'video/mp4' },
      ],
      tags: [],
    };
    const html = await render(VideoPlayer, { video, poster, locale: 'it' });
    expect(html).toMatch(/<video[^>]*\scontrols/);
    expect(html).toContain('poster="http://cms/poster.jpg"');
    expect(html.indexOf('a.webm')).toBeLessThan(html.indexOf('a.mp4'));
  });

  it('is what the video page shows for an upload, and the facade for an embed', async () => {
    const upload = embedVideo({
      source: 'upload',
      embed: undefined,
      video: { kind: 'video', sources: [{ src: 'http://cms/a.mp4', type: 'video/mp4' }], tags: [] },
    });
    const uploaded = await render(VideoPage, { locale: 'it', video: upload, profile });
    expect(uploaded).toContain('<video');
    expect(uploaded).not.toContain('data-embed-facade');
    const embedded = await render(VideoPage, { locale: 'it', video: embedVideo(), profile });
    expect(embedded).toContain('data-embed-facade');
    expect(embedded).not.toContain('<video');
  });
});

describe('posts', () => {
  it('shows an Italian post on the English site with its Italian text, marked lang="it", and an IT tag', async () => {
    const html = await render(PostPage, { locale: 'en', post: post(), profile }, '/en/blog/meditazioni');
    expect(html).toContain('Corpo italiano');
    expect(html).toMatch(/<div class="post-body[^"]*" lang="it"/);
    expect(html).toMatch(/aria-label="Italian"[^>]*>IT</);
  });

  it('shows no tag and no lang override when the post is in the page language', async () => {
    const html = await render(PostPage, { locale: 'it', post: post({ otherLanguage: false }), profile }, '/blog/meditazioni');
    expect(html).not.toMatch(/aria-label="Italiano"/);
    expect(html).not.toMatch(/class="post-body[^"]*" lang=/);
  });

  it('tags the same post in the English blog list, and marks the item text', async () => {
    const html = await render(PostListView, { locale: 'en', profile, posts: [post()] }, '/en/blog');
    expect(html).toContain('Su meditazioni');
    expect(html).toMatch(/aria-label="Italian"[^>]*>IT</);
    expect(html).toContain('lang="it"');
    expect(html).toContain('href="/en/blog/meditazioni"');
  });

  it('renders a post that does not exist as the not-found page', async () => {
    expect(await render(PostPage, { locale: 'en', post: null, profile })).toContain('This page does not exist');
  });
});

describe('section lists', () => {
  const website: WebsiteView = {
    id: 3,
    slug: 'sito',
    title: 'Il sito',
    sortDate: '2024-01-01T00:00:00.000Z',
    period: '2023-2024',
    kind: 'client',
    summary: 'Una riga',
    url: 'https://example.com/',
    stack: ['Astro'],
    challenge: 'Sfida',
    approach: [{ title: 'Scelta', body: 'Perche' }],
    outcome: 'Esito',
    tags: [],
  };

  it('render the one-line empty state in each language', async () => {
    const lists: [Parameters<typeof render>[0], string][] = [
      [PhotoSeriesListView, 'projects'],
      [VideoListView, 'videos'],
      [WebsiteListView, 'websites'],
      [PostListView, 'posts'],
      [LettureListView, 'letture'],
    ];
    for (const [view, prop] of lists) {
      expect(await render(view, { locale: 'it', profile, [prop]: [] })).toContain('Ancora niente qui.');
      expect(await render(view, { locale: 'en', profile, [prop]: [] })).toContain('Nothing here yet.');
    }
  });

  it('render each list in both languages with the language switch pointing at the twin page', async () => {
    const pairs: [Parameters<typeof render>[0], string, string, string][] = [
      [PhotoSeriesListView, 'projects', '/foto', '/en/photos'],
      [VideoListView, 'videos', '/video', '/en/videos'],
      [WebsiteListView, 'websites', '/siti', '/en/websites'],
      [PostListView, 'posts', '/blog', '/en/blog'],
      [LettureListView, 'letture', '/letture', '/en/reading'],
    ];
    for (const [view, prop, itPath, enPath] of pairs) {
      const it = await render(view, { locale: 'it', profile, [prop]: [] }, itPath);
      const en = await render(view, { locale: 'en', profile, [prop]: [] }, enPath);
      expect(it).toContain(`hreflang="en"`);
      expect(it).toContain(`href="${enPath}"`);
      expect(en).toContain(`href="${itPath}"`);
    }
  });

  it('show a website as a flat row linking to its case study', async () => {
    const html = await render(WebsiteListView, { locale: 'it', profile, websites: [website] });
    expect(html).toContain('href="/siti/sito"');
    expect(html).toContain('Il sito');
    expect(html).toContain('Una riga');
    // The row is type only: the page chrome has its own rules, the card has none.
    const card = html.slice(html.indexOf('<article'), html.indexOf('</article>'));
    expect(card).not.toMatch(/border|rounded|pill/);
  });

  it('show the case study sections of a website, in the page language', async () => {
    const html = await render(WebsitePage, { locale: 'en', website, profile });
    for (const text of ['The challenge', 'The approach', 'The outcome', 'Scelta', 'Visit the site', 'Astro', 'Client']) expect(html).toContain(text);
    expect(html).toContain('rel="noopener"');
  });
});

describe('letture list', () => {
  const lettura: LetturaView = {
    id: 4,
    slug: 'life-is-short',
    title: 'Life Is Short',
    sortDate: '2025-03-01T00:00:00.000Z',
    author: 'Paul Graham',
    url: 'https://paulgraham.com/vb.html',
    note: 'Perche conta',
  };

  it('renders title, author, note and an external link that opens the original', async () => {
    const html = await render(LettureListView, { locale: 'it', profile, letture: [lettura] });
    for (const text of ['Life Is Short', 'Paul Graham', 'Perche conta']) expect(html).toContain(text);
    expect(html).toMatch(/<a[^>]*href="https:\/\/paulgraham\.com\/vb\.html"[^>]*rel="noopener"/);
  });

  it('shows an entry whose link is unsafe as text, without a link', async () => {
    const html = await render(LettureListView, { locale: 'it', profile, letture: [{ ...lettura, url: undefined }] });
    expect(html).toContain('Life Is Short');
    expect(html).not.toContain('paulgraham');
  });

  it('has no detail route', () => {
    const pages = fileURLToPath(new URL('../src/pages/', import.meta.url));
    for (const dir of ['letture', 'en/reading']) {
      expect(existsSync(`${pages}${dir}/index.astro`)).toBe(true);
      expect(existsSync(`${pages}${dir}/[slug].astro`)).toBe(false);
    }
  });
});
