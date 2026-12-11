import { describe, expect, it } from 'vitest';
import type { Image, Post } from '@repo/shared';
import { renderPostBody } from '../src/lib/richtext';

const ctx = { cmsUrl: 'http://cms.test' };

const text = (value: string) => ({ type: 'text', text: value, format: 0, detail: 0, mode: 'normal', style: '', version: 1 });
const block = (type: string, children: unknown[], extra: object = {}) => ({
  type,
  children,
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 1,
  ...extra,
});
const body = (...children: unknown[]) => ({ root: block('root', children) }) as unknown as Post['body'];

const link = (fields: object, label: string) => block('link', [text(label)], { fields });

const image = (over: Partial<Image> = {}): Image => ({
  id: 4,
  alt: 'Un ponte',
  url: '/api/images/file/bridge.jpg',
  width: 3000,
  height: 2000,
  sizes: {
    w640: { url: '/api/images/file/bridge-640.webp', width: 640, height: 427 },
    w1280: { url: '/api/images/file/bridge-1280.webp', width: 1280, height: 853 },
  },
  createdAt: '',
  updatedAt: '',
  ...over,
});
const upload = (value: Image | number) => ({ type: 'upload', relationTo: 'images', value, fields: null, version: 3, id: 'u1' });

describe('renderPostBody', () => {
  it('renders headings, lists and paragraphs', () => {
    const { html } = renderPostBody(
      body(
        block('heading', [text('Titolo')], { tag: 'h2' }),
        block('paragraph', [text('Un paragrafo')]),
        block('list', [block('listitem', [text('uno')], { value: 1 })], { listType: 'bullet', tag: 'ul', start: 1 }),
      ),
      'it',
      ctx,
    );
    expect(html).toContain('<h2>Titolo</h2>');
    expect(html).toContain('<p>Un paragrafo</p>');
    expect(html).toMatch(/<ul[^>]*><li[^>]*>uno<\/li><\/ul>/);
  });

  it('renders an uploaded image with the site srcset and reports its media tag', () => {
    const { html, tags } = renderPostBody(body(upload(image())), 'it', ctx);
    expect(html).toContain('srcset="http://cms.test/api/images/file/bridge-640.webp 640w, http://cms.test/api/images/file/bridge-1280.webp 1280w"');
    expect(html).toContain('src="http://cms.test/api/images/file/bridge-1280.webp"');
    expect(html).toContain('alt="Un ponte"');
    expect(html).toContain('loading="lazy"');
    expect(tags).toEqual(['media:images:4']);
  });

  it('drops an upload whose document was not populated', () => {
    const { html, tags } = renderPostBody(body(block('paragraph', [text('x')]), upload(4)), 'it', ctx);
    expect(html).not.toContain('<img');
    expect(tags).toEqual([]);
  });

  it('keeps the text of a javascript: link but not the link', () => {
    const { html } = renderPostBody(body(block('paragraph', [link({ linkType: 'custom', url: 'javascript:alert(1)' }, 'clicca')])), 'it', ctx);
    expect(html).toContain('clicca');
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toContain('<a');
  });

  it('keeps an external link and opens it safely in a new tab when asked', () => {
    const { html } = renderPostBody(
      body(block('paragraph', [link({ linkType: 'custom', url: 'https://example.com/a?b=1&c=2', newTab: true }, 'fuori')])),
      'it',
      ctx,
    );
    expect(html).toContain('<a href="https://example.com/a?b=1&amp;c=2" rel="noopener noreferrer" target="_blank">fuori</a>');
  });

  it('points an internal link to a website at the section of the page language', () => {
    const internal = link({ linkType: 'internal', doc: { relationTo: 'websites', value: { id: 2, slug: 'mio-sito' } } }, 'il sito');
    const paragraph = body(block('paragraph', [internal]));
    expect(renderPostBody(paragraph, 'it', ctx).html).toContain('href="/siti/mio-sito"');
    expect(renderPostBody(paragraph, 'en', ctx).html).toContain('href="/en/websites/mio-sito"');
  });

  it('keeps the text of an internal link to a document that is gone or unpopulated', () => {
    const gone = link({ linkType: 'internal', doc: { relationTo: 'websites', value: 2 } }, 'sparito');
    const { html } = renderPostBody(body(block('paragraph', [gone])), 'it', ctx);
    expect(html).toContain('sparito');
    expect(html).not.toContain('<a');
  });

  it('escapes text that looks like markup', () => {
    const { html } = renderPostBody(body(block('paragraph', [text('<script>alert(1)</script>')])), 'it', ctx);
    expect(html).not.toContain('<script>');
  });

  it('returns an empty string for an empty body', () => {
    expect(renderPostBody(body(), 'it', ctx)).toEqual({ html: '', tags: [] });
  });
});
