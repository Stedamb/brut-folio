// Helpers of the live-preview route.

import type { ContentCollection } from '@repo/shared/cache-tags';
import { sectionSegments } from './i18n';

export type PreviewTarget = { kind: ContentCollection; id: string; path: string } | { kind: 'profile'; path: string };

const COLLECTIONS = Object.keys(sectionSegments) as ContentCollection[];

/**
 * `<collection>/<id>` previews one entry of any of the five kinds, `globals/profile` previews the
 * homepage with the profile's draft. The returned path is what the token is signed over.
 */
export function parsePreviewTarget(param: string | undefined): PreviewTarget | null {
  const path = (param ?? '').replace(/^\/+|\/+$/g, '');
  const entry = /^([a-z-]+)\/(\d+)$/.exec(path);
  if (entry && COLLECTIONS.includes(entry[1] as ContentCollection)) return { kind: entry[1] as ContentCollection, id: entry[2], path };
  if (path === 'globals/profile') return { kind: 'profile', path };
  return null;
}

/**
 * Never cached, never indexed, and framable by the CMS admin only (the admin shows the page
 * in an iframe). `cmsUrl` is the origin of the CMS.
 */
export function previewHeaders(cmsUrl: string): Record<string, string> {
  return {
    'cache-control': 'private, no-store, max-age=0',
    'cdn-cache-control': 'no-store',
    'vercel-cdn-cache-control': 'no-store',
    'content-security-policy': `frame-ancestors ${new URL(cmsUrl).origin}`,
    'x-robots-tag': 'noindex, nofollow',
  };
}
