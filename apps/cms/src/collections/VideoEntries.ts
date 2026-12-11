import { parseEmbedUrl } from '@repo/shared/embed'
import type { CollectionBeforeValidateHook } from 'payload'

import { sortDateField } from '../fields/dates'
import { videoEntryLivePreview } from '../preview/live-preview'
import { archiveCollection, slugField } from './archive'

// A video is either an uploaded file or a YouTube/Vimeo link, never both. `source` decides
// which, and it is authoritative: the admin form still submits the fields it hides, and API
// and MCP writes can send anything, so this hook empties the side `source` does not select on
// every save, drafts and autosaves included.
const keepSelectedSource: CollectionBeforeValidateHook = ({ data, originalDoc }) => {
  if (!data) return data
  const source = data.source ?? originalDoc?.source ?? 'upload'
  if (source === 'embed') {
    data.file = null
  } else {
    data.embedUrl = null
    data.poster = null
  }
  return data
}

const isEmbed = (_: unknown, siblingData: { source?: string }) => siblingData?.source === 'embed'
const isUpload = (_: unknown, siblingData: { source?: string }) => (siblingData?.source ?? 'upload') === 'upload'

// The slug is `video-entries` because `videos` is the upload collection that stores the files.
// The explicit GraphQL names keep the type from clashing with the upload collection's `Video`.
export const VideoEntries = archiveCollection('video-entries', videoEntryLivePreview, {
  labels: { singular: 'Video', plural: 'Videos' },
  graphQL: { singularName: 'VideoEntry', pluralName: 'VideoEntries' },
  admin: {
    description: 'Short clips and loops are uploaded; long videos are embedded from YouTube or Vimeo.',
    useAsTitle: 'title',
    defaultColumns: ['title', 'source', 'sortDate', '_status', 'updatedAt'],
  },
  defaultSort: '-sortDate',
  hooks: { beforeValidate: [keepSelectedSource] },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    slugField,
    sortDateField,
    { name: 'place', type: 'text', admin: { description: 'Where it was filmed, if it matters.' } },
    { name: 'description', type: 'textarea', localized: true },
    {
      name: 'source',
      type: 'radio',
      required: true,
      defaultValue: 'upload',
      options: [
        { label: 'Uploaded file', value: 'upload' },
        { label: 'YouTube or Vimeo link', value: 'embed' },
      ],
      admin: { layout: 'horizontal' },
    },
    {
      name: 'file',
      label: 'Video file',
      type: 'upload',
      relationTo: 'videos',
      required: true,
      admin: { condition: isUpload },
    },
    {
      name: 'embedUrl',
      label: 'YouTube or Vimeo link',
      type: 'text',
      required: true,
      validate: (value: string | null | undefined, { siblingData }: { siblingData: { source?: string } }) =>
        siblingData?.source !== 'embed' || (value && parseEmbedUrl(value)) ? true : 'Enter a YouTube or Vimeo video link.',
      admin: { condition: isEmbed },
    },
    {
      name: 'poster',
      type: 'upload',
      relationTo: 'images',
      required: true,
      admin: {
        condition: isEmbed,
        description: 'Shown until the visitor presses play, so nothing is loaded from YouTube or Vimeo before then.',
      },
    },
  ],
})
