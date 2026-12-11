import type { Form, Letture, Post, Profile, Project, VideoEntry, Website } from '@repo/shared';
import type { ContentCollection } from '@repo/shared/cache-tags';
import type { Locale } from './i18n';
import { bypassHeader, cmsUrl, env } from './env';
import {
  mapContactForm,
  mapLettura,
  mapPost,
  mapProfile,
  mapProject,
  mapVideoEntry,
  mapWebsite,
  type ContactFormView,
  type LetturaView,
  type MapContext,
  type PostView,
  type ProfileView,
  type ProjectView,
  type VideoEntryView,
  type WebsiteView,
} from './mappers';

// Thin read-only client for the public Payload REST API. Anonymous requests only see
// published documents, and `locale` falls back to Italian when a translation is missing.

// Deep enough to populate items -> video -> poster/webm and the profile hero -> poster.
const DEPTH = '2';

// Section lists are not paginated yet. The newest first, up to this many entries.
export const LIST_LIMIT = 100;

/** Matches the slug the CMS seed gives the contact form. */
export const CONTACT_FORM_SLUG = 'contact';

// A hung CMS must not hold a page render, a preview or a contact submission open.
export const CMS_TIMEOUT_MS = 8000;

const defaultContext = (): MapContext => ({
  cmsUrl: cmsUrl(),
});

async function get<T>(path: string, params: Record<string, string>, { cmsUrl }: MapContext): Promise<T> {
  const url = new URL(path, cmsUrl);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, { signal: AbortSignal.timeout(CMS_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`CMS request failed: ${response.status} ${url.pathname}`);
  return (await response.json()) as T;
}

// Section lists and entries of every kind. Anonymous requests only see published entries.

const listOf = async <T>(collection: ContentCollection, locale: Locale, limit: number, ctx: MapContext): Promise<T[]> =>
  (await get<{ docs: T[] }>(`/api/${collection}`, { locale, depth: DEPTH, limit: String(limit), sort: '-sortDate' }, ctx)).docs;

const oneOf = async <T>(collection: ContentCollection, slug: string, locale: Locale, ctx: MapContext): Promise<T | null> =>
  (await get<{ docs: T[] }>(`/api/${collection}`, { locale, depth: DEPTH, limit: '1', 'where[slug][equals]': slug }, ctx)).docs[0] ?? null;

export async function getProjects(
  locale: Locale,
  { limit = LIST_LIMIT }: { limit?: number } = {},
  ctx: MapContext = defaultContext(),
): Promise<ProjectView[]> {
  return (await listOf<Project>('projects', locale, limit, ctx)).map((doc) => mapProject(doc, ctx));
}

export async function getProject(slug: string, locale: Locale, ctx: MapContext = defaultContext()): Promise<ProjectView | null> {
  const { docs } = await get<{ docs: Project[] }>(
    '/api/projects',
    { locale, depth: DEPTH, limit: '1', 'where[slug][equals]': slug },
    ctx,
  );
  return docs[0] ? mapProject(docs[0], ctx) : null;
}

// Section lists and detail pages of the other kinds. Anonymous requests only see published entries.

export async function getVideoEntries(locale: Locale, { limit = LIST_LIMIT }: { limit?: number } = {}, ctx: MapContext = defaultContext()): Promise<VideoEntryView[]> {
  return (await listOf<VideoEntry>('video-entries', locale, limit, ctx)).map((doc) => mapVideoEntry(doc, ctx));
}

export async function getVideoEntry(slug: string, locale: Locale, ctx: MapContext = defaultContext()): Promise<VideoEntryView | null> {
  const doc = await oneOf<VideoEntry>('video-entries', slug, locale, ctx);
  return doc && mapVideoEntry(doc, ctx);
}

export async function getWebsites(locale: Locale, { limit = LIST_LIMIT }: { limit?: number } = {}, ctx: MapContext = defaultContext()): Promise<WebsiteView[]> {
  return (await listOf<Website>('websites', locale, limit, ctx)).map((doc) => mapWebsite(doc, ctx));
}

export async function getWebsite(slug: string, locale: Locale, ctx: MapContext = defaultContext()): Promise<WebsiteView | null> {
  const doc = await oneOf<Website>('websites', slug, locale, ctx);
  return doc && mapWebsite(doc, ctx);
}

export async function getPosts(locale: Locale, { limit = LIST_LIMIT }: { limit?: number } = {}, ctx: MapContext = defaultContext()): Promise<PostView[]> {
  return (await listOf<Post>('posts', locale, limit, ctx)).map((doc) => mapPost(doc, ctx, locale));
}

export async function getPost(slug: string, locale: Locale, ctx: MapContext = defaultContext()): Promise<PostView | null> {
  const doc = await oneOf<Post>('posts', slug, locale, ctx);
  return doc && mapPost(doc, ctx, locale);
}

export async function getLetture(locale: Locale, { limit = LIST_LIMIT }: { limit?: number } = {}, ctx: MapContext = defaultContext()): Promise<LetturaView[]> {
  return (await listOf<Letture>('letture', locale, limit, ctx)).map(mapLettura);
}

export async function getProfile(locale: Locale, ctx: MapContext = defaultContext()): Promise<ProfileView> {
  return mapProfile(await get<Profile>('/api/globals/profile', { locale, depth: DEPTH }, ctx), ctx);
}

/** The contact form, looked up by its stable slug. Null when the CMS has none (the page then shows the email card). */
export async function getContactForm(locale: Locale, ctx: MapContext = defaultContext()): Promise<ContactFormView | null> {
  const { docs } = await get<{ docs: Form[] }>(
    '/api/forms',
    { locale, depth: '0', limit: '1', 'where[slug][equals]': CONTACT_FORM_SLUG },
    ctx,
  );
  return docs[0] ? mapContactForm(docs[0]) : null;
}

// --- Live preview ---------------------------------------------------------------
// Drafts are read server-to-server with the read-only `preview` API-key user. The route
// verifies the preview token before calling any of this, so the key never serves anonymous
// requests directly.

async function previewRequest<T>(path: string, params: Record<string, string>, body: unknown, { cmsUrl }: MapContext): Promise<T | null> {
  const key = env('PREVIEW_API_KEY');
  if (!key) throw new Error('PREVIEW_API_KEY is not set');
  const url = new URL(path, cmsUrl);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const response = await fetch(url, {
    signal: AbortSignal.timeout(CMS_TIMEOUT_MS),
    // With a body, Payload merges it into the document (the find endpoint's `data` argument)
    // and populates relationships at the requested depth, exactly as for a saved draft.
    method: body ? 'POST' : 'GET',
    headers: {
      authorization: `users API-Key ${key}`,
      ...bypassHeader(),
      ...(body ? { 'content-type': 'application/json', 'x-payload-http-method-override': 'GET' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`CMS preview request failed: ${response.status} ${url.pathname}`);
  return (await response.json()) as T;
}

/** `data` is the admin's unsaved form state. Without it the saved draft is shown. */
async function previewDoc<T extends { id: number | string }>(
  collection: ContentCollection,
  id: string,
  locale: Locale,
  data: object | undefined,
  ctx: MapContext,
): Promise<T | null> {
  const doc = await previewRequest<T>(
    `/api/${collection}/${encodeURIComponent(id)}`,
    data ? {} : { locale, depth: DEPTH, draft: 'true' },
    data && { data, depth: Number(DEPTH), locale, flattenLocales: false },
    ctx,
  );
  // A merged document carries no id (the form state has none).
  return doc && ({ ...doc, id: doc.id ?? (Number.isNaN(Number(id)) ? id : Number(id)) } as T);
}

export async function getPreviewProject(id: string, locale: Locale, data?: object, ctx: MapContext = defaultContext()): Promise<ProjectView | null> {
  const doc = await previewDoc<Project>('projects', id, locale, data, ctx);
  return doc && mapProject(doc, ctx);
}

export async function getPreviewVideoEntry(id: string, locale: Locale, data?: object, ctx: MapContext = defaultContext()): Promise<VideoEntryView | null> {
  const doc = await previewDoc<VideoEntry>('video-entries', id, locale, data, ctx);
  return doc && mapVideoEntry(doc, ctx);
}

export async function getPreviewWebsite(id: string, locale: Locale, data?: object, ctx: MapContext = defaultContext()): Promise<WebsiteView | null> {
  const doc = await previewDoc<Website>('websites', id, locale, data, ctx);
  return doc && mapWebsite(doc, ctx);
}

export async function getPreviewPost(id: string, locale: Locale, data?: object, ctx: MapContext = defaultContext()): Promise<PostView | null> {
  const doc = await previewDoc<Post>('posts', id, locale, data, ctx);
  return doc && mapPost(doc, ctx, locale);
}

export async function getPreviewLettura(id: string, locale: Locale, data?: object, ctx: MapContext = defaultContext()): Promise<LetturaView | null> {
  const doc = await previewDoc<Letture>('letture', id, locale, data, ctx);
  return doc && mapLettura(doc);
}

export async function getPreviewProfile(locale: Locale, data?: object, ctx: MapContext = defaultContext()): Promise<ProfileView | null> {
  const doc = await previewRequest<Profile>(
    '/api/globals/profile',
    data ? {} : { locale, depth: DEPTH, draft: 'true' },
    data && { data, depth: Number(DEPTH), locale, flattenLocales: false },
    ctx,
  );
  return doc ? mapProfile(doc, ctx) : null;
}
