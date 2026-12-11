import {
  BlockquoteFeature,
  BoldFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
  UploadFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { sortDateField } from '../fields/dates'
import { postLivePreview } from '../preview/live-preview'
import { archiveCollection, slugField } from './archive'

// Only the nodes the site can render. The web app turns the body into HTML with one converter
// per node type, so anything else the editor could produce would show up as "unknown node".
const bodyEditor = lexicalEditor({
  features: [
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    BoldFeature(),
    ItalicFeature(),
    UnorderedListFeature(),
    OrderedListFeature(),
    BlockquoteFeature(),
    HorizontalRuleFeature(),
    LinkFeature({ enabledCollections: ['projects', 'video-entries', 'websites', 'posts'] }),
    UploadFeature({ collections: { images: { fields: [] } } }),
  ],
})

// A post is written in one language and shown, tagged, in both versions of the site, so its
// text is not localized.
export const Posts = archiveCollection('posts', postLivePreview, {
  labels: { singular: 'Post', plural: 'Posts' },
  graphQL: { singularName: 'Post', pluralName: 'Posts' },
  admin: {
    description: 'My own writing, in the language I wrote it in.',
    useAsTitle: 'title',
    defaultColumns: ['title', 'language', 'sortDate', '_status', 'updatedAt'],
  },
  defaultSort: '-sortDate',
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField,
    sortDateField,
    {
      name: 'language',
      type: 'select',
      required: true,
      defaultValue: 'it',
      options: [
        { label: 'Italiano', value: 'it' },
        { label: 'English', value: 'en' },
      ],
      admin: { description: 'The language this post is written in.' },
    },
    { name: 'excerpt', type: 'textarea', admin: { description: 'A line or two, shown in lists and on the homepage.' } },
    { name: 'cover', type: 'upload', relationTo: 'images' },
    { name: 'body', type: 'richText', required: true, editor: bodyEditor },
  ],
})
