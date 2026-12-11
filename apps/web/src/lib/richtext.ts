import { convertLexicalToHTML, type HTMLConverter, type HTMLConverters } from '@payloadcms/richtext-lexical/html';
import type { Image, Post } from '@repo/shared';
import type { ContentCollection } from '@repo/shared/cache-tags';
import { sectionPath, type Locale } from './i18n';
import { mapImage, safeUrl, type MapContext } from './mappers';

// Turns a post body (Lexical JSON) into HTML with the official converter, replacing its link and
// upload converters. Links go through the same scheme allow-list as every other URL on the site,
// and images use the site's srcset and report their media tags, so replacing a picture in the
// CMS purges the posts that show it.

/** Image `sizes` hint: the reading column is narrower than the window on large screens. */
export const POST_IMAGE_SIZES = '(min-width: 1024px) 50vw, 100vw';

// Letture has no detail page, and the editor does not offer it as a link target anyway.
const LINKABLE: readonly ContentCollection[] = ['projects', 'video-entries', 'websites', 'posts'];

export interface RenderedBody {
  html: string;
  /** Cache tags of the images the body shows. */
  tags: string[];
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

interface LinkNode {
  children: never[];
  fields: { linkType?: string; url?: string | null; newTab?: boolean | null; doc?: { relationTo?: string; value?: unknown } | null };
}
interface UploadNode {
  relationTo?: string;
  value?: unknown;
}

export function renderPostBody(body: Post['body'], locale: Locale, ctx: MapContext): RenderedBody {
  const tags: string[] = [];

  const hrefOf = ({ fields }: LinkNode): string | undefined => {
    if (fields.linkType !== 'internal') return safeUrl(fields.url);
    const { relationTo, value } = fields.doc ?? {};
    const slug = value && typeof value === 'object' ? (value as { slug?: unknown }).slug : undefined;
    // An unpopulated or deleted target has no slug to point at: show the text unlinked.
    return typeof slug === 'string' && LINKABLE.includes(relationTo as ContentCollection)
      ? sectionPath(relationTo as ContentCollection, locale, slug)
      : undefined;
  };

  const link: HTMLConverter<LinkNode> = ({ node, nodesToHTML }) => {
    const children = nodesToHTML({ nodes: node.children }).join('');
    const href = hrefOf(node);
    if (!href) return children;
    const target = node.fields.newTab ? ' rel="noopener noreferrer" target="_blank"' : '';
    return `<a href="${escapeHtml(href)}"${target}>${children}</a>`;
  };

  const upload: HTMLConverter<UploadNode> = ({ node }) => {
    if (node.relationTo !== 'images' || !node.value || typeof node.value !== 'object') return '';
    const photo = mapImage(node.value as Image, ctx);
    if (!photo) return '';
    tags.push(...photo.tags);
    const attributes = [
      `src="${escapeHtml(photo.src)}"`,
      photo.srcset && `srcset="${escapeHtml(photo.srcset)}" sizes="${POST_IMAGE_SIZES}"`,
      `alt="${escapeHtml(photo.alt)}"`,
      photo.width && `width="${photo.width}"`,
      photo.height && `height="${photo.height}"`,
      'loading="lazy" decoding="async"',
    ].filter(Boolean);
    return `<img ${attributes.join(' ')} />`;
  };

  const html = convertLexicalToHTML({
    data: body as never,
    disableContainer: true,
    converters: ({ defaultConverters }) =>
      ({ ...defaultConverters, link, autolink: link, upload }) as unknown as HTMLConverters,
  });
  return { html, tags: [...new Set(tags)] };
}
