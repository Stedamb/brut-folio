import type { CollectionConfig, Field, LivePreviewConfig } from 'payload'
import type { ContentCollection } from '@repo/shared/cache-tags'

import { readPublished } from '../access/published'
import { isOwner, isOwnerOrDemo } from '../access/roles'
import { sortDateField } from '../fields/dates'
import { purgeHooks } from '../hooks/purge'

// What the five kinds of work have in common: drafts with autosave and scheduled publishing,
// public reads of published documents only, the same cache purge on publish, live preview and
// one place in the admin. Each collection adds only its own fields.

// One slug across languages keeps ids, cache tags and the language switch simple.
export const slugField: Field = { name: 'slug', type: 'text', required: true, unique: true, index: true }


export function archiveCollection(
  slug: ContentCollection,
  livePreview: LivePreviewConfig,
  config: Omit<CollectionConfig, 'slug' | 'access' | 'versions' | 'lockDocuments'>,
): CollectionConfig {
  const purge = purgeHooks(slug)
  return {
    ...config,
    slug,
    admin: { group: 'Archivio', livePreview, ...config.admin },
    lockDocuments: false,
    hooks: {
      ...config.hooks,
      beforeChange: [purge.capture, ...(config.hooks?.beforeChange ?? [])],
      afterChange: [purge.change, ...(config.hooks?.afterChange ?? [])],
      afterDelete: [purge.remove, ...(config.hooks?.afterDelete ?? [])],
    },
    versions: { maxPerDoc: 50, drafts: { autosave: true, schedulePublish: true } },
    access: {
      read: readPublished,
      create: isOwner,
      update: isOwnerOrDemo,
      delete: isOwner,
      readVersions: ({ req: { user } }) => Boolean(user),
    },
  }
}
