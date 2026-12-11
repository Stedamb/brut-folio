import type { CollectionConfig } from 'payload'

import { readPublished } from '../access/published'
import { isOwner, isOwnerOrDemo } from '../access/roles'
import { sortDateField } from '../fields/dates'
import { projectLivePreview } from '../preview/live-preview'
import { purgeHooks } from '../hooks/purge'

const purge = purgeHooks('projects')

export const Projects: CollectionConfig = {
  // The slug stays `projects`: renaming it would reach the version tables, the MCP key columns and
  // pending scheduled publishes. Only the labels and the public routes say "photo series".
  slug: 'projects',
  // The admin has one language (English), so the labels are plain strings.
  labels: { singular: 'Photo series', plural: 'Photo series' },
  admin: {
    group: 'Archivio',
    description: 'Photo and video series: a shoot, a trip or an assignment, with its gallery.',
    useAsTitle: 'title',
    defaultColumns: ['title', 'client', 'sortDate', 'order', '_status', 'updatedAt'],
    livePreview: projectLivePreview,
  },
  defaultSort: 'order',
  lockDocuments: false,
  hooks: { beforeChange: [purge.capture], afterChange: [purge.change], afterDelete: [purge.remove] },
  versions: {
    maxPerDoc: 50,
    drafts: { autosave: true, schedulePublish: true },
  },
  access: {
    read: readPublished,
    create: isOwner,
    update: isOwnerOrDemo,
    delete: isOwner,
    readVersions: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    // One slug across languages keeps ids, cache tags and the language switch simple.
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'client', type: 'text', required: true },
    { name: 'role', type: 'text', localized: true },
    { name: 'date', label: 'Period', type: 'text', admin: { description: 'Shown next to the title, for example "2018-2022". Free text.' } },
    sortDateField,
    { name: 'preview', type: 'textarea', localized: true, admin: { description: 'Short teaser shown on the homepage cards.' } },
    { name: 'description', type: 'textarea', localized: true },
    { name: 'credits', type: 'textarea', localized: true },
    {
      name: 'externalLink',
      type: 'group',
      fields: [
        { name: 'label', type: 'text', localized: true },
        { name: 'href', type: 'text' },
      ],
    },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      index: true,
      admin: { position: 'sidebar', description: 'Lower numbers come first on the site.' },
    },
    {
      // The first item is the cover on the homepage and the portfolio.
      name: 'items',
      type: 'blocks',
      required: true,
      minRows: 1,
      blocks: [
        {
          slug: 'photo',
          labels: { singular: 'Photo', plural: 'Photos' },
          fields: [
            { name: 'image', type: 'upload', relationTo: 'images', required: true },
            { name: 'caption', type: 'text', localized: true },
          ],
        },
        {
          slug: 'video',
          // Without this the block's GraphQL type (Video) collides with the videos collection's.
          graphQL: { singularName: 'ProjectVideoBlock' },
          labels: { singular: 'Video', plural: 'Videos' },
          fields: [{ name: 'video', type: 'upload', relationTo: 'videos', required: true }],
        },
      ],
    },
  ],
}
