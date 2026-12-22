import type { Form, Image, Letture, Post, Profile, Project, Video, VideoEntry, Website } from '@repo/shared';
import { mediaTag, type ContentCollection } from '@repo/shared/cache-tags';
import { embedFor, type EmbedView } from './embed';
import { sectionPath, type Locale } from './i18n';
import { renderPostBody } from './richtext';

// Converts Payload documents into the plain shapes the components take. Every
// URL-valued field goes through safeUrl here, on the public and the preview render alike.

export interface MapContext {
  /** Base URL of the CMS, used to absolutise relative media URLs. */
  cmsUrl: string;
}

export interface PhotoItem {
  kind: 'photo';
  src: string;
  srcset: string;
  alt: string;
  caption?: string;
  /** CSS object-position built from the focal point set in the CMS. */
  objectPosition: string;
  width?: number;
  height?: number;
  /** Cache tags of the media documents behind this item. */
  tags: string[];
}

export interface VideoItem {
  kind: 'video';
  /** WebM first when present, then MP4: browsers use the first source they support. */
  sources: { src: string; type: string }[];
  poster?: string;
  /** Cache tags of the media documents behind this item. */
  tags: string[];
}

export type MediaItem = PhotoItem | VideoItem;

export interface ProjectView {
  /** Document id, the cache tag key (slugs can change). */
  id: number | string;
  slug: string;
  title: string;
  client: string;
  role: string;
  /** Free-form so it can hold ranges such as "2018-2022". */
  date: string;
  /** What lists are ordered by (ISO timestamp). */
  sortDate: string;
  preview: string;
  description: string;
  credits?: string;
  externalLink?: { label: string; href: string };
  featured: boolean;
  items: MediaItem[];
  /** The first item is the cover on the homepage and the portfolio. */
  cover?: MediaItem;
}

export interface ProfileView {
  name: string;
  role: string;
  bio: string;
  photo?: PhotoItem;
  hero?: MediaItem;
  clients: string[];
  email?: string;
  emailHref?: string;
  phone?: string;
  phoneHref?: string;
  instagram?: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/** Returns the normalised URL when its scheme is http, https or mailto, otherwise undefined. */
export function safeUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value.trim());
    return ALLOWED_PROTOCOLS.has(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const absolute = (url: string | null | undefined, { cmsUrl }: MapContext): string | undefined =>
  url ? new URL(url, cmsUrl).href : undefined;

const populated = <T extends object>(value: number | T | null | undefined): T | undefined =>
  value && typeof value === 'object' ? value : undefined;

const SIZE_KEYS = ['w640', 'w1280', 'w1920', 'w2560'] as const;

export function mapImage(image: Image, ctx: MapContext, caption?: string | null): PhotoItem | undefined {
  const sizes = SIZE_KEYS.flatMap((key) => {
    const size = image.sizes?.[key];
    const url = absolute(size?.url, ctx);
    return url && size?.width ? [{ url, width: size.width }] : [];
    // Small originals are not enlarged, so several sizes can be the same file: list it once.
  }).filter((size, index, all) => all.findIndex((other) => other.url === size.url) === index);
  const src = absolute(image.sizes?.w1280?.url, ctx) ?? absolute(image.url, ctx) ?? sizes[0]?.url;
  if (!src) return undefined;
  return {
    kind: 'photo',
    src,
    srcset: sizes.map(({ url, width }) => `${url} ${width}w`).join(', '),
    alt: image.alt ?? '',
    caption: caption || undefined,
    objectPosition: `${image.focalX ?? 50}% ${image.focalY ?? 50}%`,
    width: image.width ?? undefined,
    height: image.height ?? undefined,
    tags: [mediaTag('images', image.id)],
  };
}

export function mapVideo(video: Video, ctx: MapContext): VideoItem | undefined {
  const mp4 = absolute(video.url, ctx);
  if (!mp4) return undefined;
  const webm = populated(video.webm);
  const webmUrl = absolute(webm?.url, ctx);
  const poster = populated(video.poster);
  return {
    kind: 'video',
    sources: [
      ...(webmUrl ? [{ src: webmUrl, type: webm?.mimeType || 'video/webm' }] : []),
      { src: mp4, type: video.mimeType || 'video/mp4' },
    ],
    poster: poster ? mapImage(poster, ctx)?.src : undefined,
    tags: [mediaTag('videos', video.id), ...(webm ? [mediaTag('videos', webm.id)] : []), ...(poster ? [mediaTag('images', poster.id)] : [])],
  };
}

export function mapProject(doc: Project, ctx: MapContext): ProjectView {
  const items = doc.items.flatMap((item): MediaItem[] => {
    const mapped =
      item.blockType === 'photo'
        ? ((image) => image && mapImage(image, ctx, item.caption))(populated(item.image))
        : ((video) => video && mapVideo(video, ctx))(populated(item.video));
    return mapped ? [mapped] : [];
  });
  const href = safeUrl(doc.externalLink?.href);
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    client: doc.client,
    role: doc.role ?? '',
    date: doc.date ?? '',
    sortDate: doc.sortDate,
    preview: doc.preview ?? '',
    description: doc.description ?? '',
    credits: doc.credits || undefined,
    externalLink: href ? { label: doc.externalLink?.label || href, href } : undefined,
    featured: Boolean(doc.featured),
    items,
    cover: items[0],
  };
}

// --- The other kinds ------------------------------------------------------------

export interface VideoEntryView {
  id: number | string;
  slug: string;
  title: string;
  sortDate: string;
  place?: string;
  description: string;
  source: 'upload' | 'embed';
  /** The uploaded file (source `upload`). */
  video?: VideoItem;
  /** The validated YouTube or Vimeo video (source `embed`). */
  embed?: EmbedView;
  /** The poster of an embed, or the uploaded file's poster. Lists use it as the cover. */
  poster?: PhotoItem;
  /** Cache tags of the media documents behind this video. */
  tags: string[];
}

export interface WebsiteView {
  id: number | string;
  slug: string;
  title: string;
  sortDate: string;
  period?: string;
  kind: Website['kind'];
  summary: string;
  /** Null when the stored link is not http(s). */
  url?: string;
  repository?: string;
  cover?: PhotoItem;
  stack: string[];
  challenge: string;
  approach: { title: string; body: string }[];
  outcome: string;
  tags: string[];
}

export type PostLanguage = Post['language'];

export interface PostView {
  id: number | string;
  slug: string;
  title: string;
  sortDate: string;
  /** The language the post was written in. */
  language: PostLanguage;
  /** True when the page language differs, so the page shows the language tag and marks the text with `lang`. */
  otherLanguage: boolean;
  excerpt: string;
  cover?: PhotoItem;
  /** The body rendered to HTML by richtext.ts. */
  bodyHtml: string;
  /** Cache tags of the cover and of the images in the body. */
  tags: string[];
}

export interface LetturaView {
  id: number | string;
  slug: string;
  title: string;
  sortDate: string;
  author: string;
  /** Null when the stored link is not http(s): the entry is then shown without a link. */
  url?: string;
  note: string;
}

export function mapVideoEntry(doc: VideoEntry, ctx: MapContext): VideoEntryView {
  const file = populated(doc.file);
  const video = doc.source === 'upload' && file ? mapVideo(file, ctx) : undefined;
  const posterDoc = doc.source === 'embed' ? populated(doc.poster) : populated(file?.poster);
  const poster = posterDoc && mapImage(posterDoc, ctx);
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    sortDate: doc.sortDate,
    place: doc.place || undefined,
    description: doc.description ?? '',
    source: doc.source,
    video,
    embed: (doc.source === 'embed' && embedFor(doc.embedUrl)) || undefined,
    poster,
    tags: [...(video?.tags ?? []), ...(poster?.tags ?? [])],
  };
}

export function mapWebsite(doc: Website, ctx: MapContext): WebsiteView {
  const cover = ((image) => image && mapImage(image, ctx))(populated(doc.cover));
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    sortDate: doc.sortDate,
    period: doc.period || undefined,
    kind: doc.kind,
    summary: doc.summary ?? '',
    url: safeUrl(doc.url),
    repository: safeUrl(doc.repository),
    cover,
    stack: doc.stack ?? [],
    challenge: doc.challenge ?? '',
    approach: (doc.approach ?? []).map(({ title, body }) => ({ title, body })),
    outcome: doc.outcome ?? '',
    tags: cover?.tags ?? [],
  };
}

/** `locale` is the language of the page the post is shown on. */
export function mapPost(doc: Post, ctx: MapContext, locale: Locale): PostView {
  const cover = ((image) => image && mapImage(image, ctx))(populated(doc.cover));
  const body = renderPostBody(doc.body, locale, ctx);
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    sortDate: doc.sortDate,
    language: doc.language,
    otherLanguage: doc.language !== locale,
    excerpt: doc.excerpt ?? '',
    cover,
    bodyHtml: body.html,
    tags: [...(cover?.tags ?? []), ...body.tags],
  };
}

export function mapLettura(doc: Letture): LetturaView {
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    sortDate: doc.sortDate,
    author: doc.author,
    url: safeUrl(doc.url),
    note: doc.note ?? '',
  };
}

// --- Section rows and the homepage feed -----------------------------------------

/** One shape for every kind: ItemCard shows it in section lists, ContentSection in the homepage feed. */
export interface FeedItem {
  kind: ContentCollection;
  id: number | string;
  title: string;
  /** ISO timestamp the feed is ordered by. */
  sortDate: string;
  /** Own page, or the original source for Letture. Missing when a Letture link is unsafe. */
  href?: string;
  /** The link leaves the site. */
  external: boolean;
  cover?: PhotoItem;
  /** The moving cover of a photo series that opens with a video. Only the homepage plays it. */
  video?: VideoItem;
  /** A line under the title: a summary, an excerpt or a note. */
  summary?: string;
  /** A short text next to the date: a period, a place or the author. */
  meta?: string;
  /** Posts only. */
  language?: PostLanguage;
  /** Posts only: the post is in another language than the page, so it carries the tag. */
  otherLanguage?: boolean;
  /** Cache tags of the media behind the cover. */
  tags: string[];
}

export const projectItem = (project: ProjectView, locale: Locale): FeedItem => ({
  kind: 'projects',
  id: project.id,
  title: project.title,
  sortDate: project.sortDate,
  href: sectionPath('projects', locale, project.slug),
  external: false,
  cover: project.cover?.kind === 'photo' ? project.cover : undefined,
  video: project.cover?.kind === 'video' ? project.cover : undefined,
  summary: project.preview || undefined,
  meta: project.date || undefined,
  tags: project.cover?.tags ?? [],
});

export const videoEntryItem = (video: VideoEntryView, locale: Locale): FeedItem => ({
  kind: 'video-entries',
  id: video.id,
  title: video.title,
  sortDate: video.sortDate,
  href: sectionPath('video-entries', locale, video.slug),
  external: false,
  cover: video.poster,
  meta: video.place,
  tags: video.poster?.tags ?? [],
});

export const websiteItem = (website: WebsiteView, locale: Locale): FeedItem => ({
  kind: 'websites',
  id: website.id,
  title: website.title,
  sortDate: website.sortDate,
  href: sectionPath('websites', locale, website.slug),
  external: false,
  cover: website.cover,
  summary: website.summary || undefined,
  meta: website.period,
  tags: website.cover?.tags ?? [],
});

export const postItem = (post: PostView, locale: Locale): FeedItem => ({
  kind: 'posts',
  id: post.id,
  title: post.title,
  sortDate: post.sortDate,
  href: sectionPath('posts', locale, post.slug),
  external: false,
  cover: post.cover,
  summary: post.excerpt || undefined,
  language: post.language,
  otherLanguage: post.otherLanguage,
  tags: post.cover?.tags ?? [],
});

export const letturaItem = (lettura: LetturaView): FeedItem => ({
  kind: 'letture',
  id: lettura.id,
  title: lettura.title,
  sortDate: lettura.sortDate,
  href: lettura.url,
  external: true,
  summary: lettura.note || undefined,
  meta: lettura.author,
  tags: [],
});

export function mapProfile(doc: Profile, ctx: MapContext): ProfileView {
  const photo = populated(doc.photo);
  const hero = doc.hero?.value && typeof doc.hero.value === 'object' ? doc.hero : undefined;
  const email = doc.contact?.email || undefined;
  const phone = doc.contact?.phone || undefined;
  return {
    name: doc.name,
    role: doc.role ?? '',
    bio: doc.bio ?? '',
    photo: photo && mapImage(photo, ctx),
    hero:
      hero?.relationTo === 'images'
        ? mapImage(hero.value as Image, ctx)
        : hero?.relationTo === 'videos'
          ? mapVideo(hero.value as Video, ctx)
          : undefined,
    clients: (doc.clients ?? []).map((client) => client.name),
    email,
    emailHref: safeUrl(email && `mailto:${email}`),
    phone,
    phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : undefined,
    instagram: safeUrl(doc.contact?.instagram),
  };
}

// --- Contact form ---------------------------------------------------------------

export interface ContactFieldView {
  name: string;
  label: string;
  type: 'text' | 'email' | 'textarea';
  required: boolean;
}

export interface ContactFormView {
  id: number | string;
  fields: ContactFieldView[];
  submitLabel: string;
  /** Plain text of the form's confirmation message, when the owner wrote one. */
  confirmation?: string;
}

// The Lexical confirmation message flattened to text: paragraphs joined by a space.
const lexicalText = (node: unknown): string => {
  if (!node || typeof node !== 'object') return '';
  const { text, children } = node as { text?: unknown; children?: unknown };
  if (typeof text === 'string') return text;
  return Array.isArray(children) ? children.map(lexicalText).join(' ') : '';
};

export function mapContactForm(form: Form): ContactFormView {
  return {
    id: form.id,
    fields: (form.fields ?? []).map((field) => ({
      name: field.name,
      label: field.label || field.name,
      type: field.blockType,
      required: Boolean(field.required),
    })),
    submitLabel: form.submitButtonLabel || '',
    confirmation: form.confirmationType === 'message' ? lexicalText(form.confirmationMessage?.root).trim() || undefined : undefined,
  };
}
