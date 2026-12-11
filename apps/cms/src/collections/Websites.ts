import { periodField, sortDateField } from '../fields/dates'
import { websiteLivePreview } from '../preview/live-preview'
import { archiveCollection, slugField } from './archive'

// A website case study: what it had to solve, the decisions that shaped it and where it stands.
export const Websites = archiveCollection('websites', websiteLivePreview, {
  labels: { singular: 'Website', plural: 'Websites' },
  graphQL: { singularName: 'Website', pluralName: 'Websites' },
  admin: {
    description: 'Sites and apps I built, written up as case studies.',
    useAsTitle: 'title',
    defaultColumns: ['title', 'kind', 'sortDate', '_status', 'updatedAt'],
  },
  defaultSort: '-sortDate',
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    slugField,
    sortDateField,
    periodField,
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'personal',
      options: [
        { label: 'Client', value: 'client' },
        { label: 'Personal', value: 'personal' },
        { label: 'Side project', value: 'side' },
      ],
    },
    { name: 'summary', type: 'textarea', localized: true, admin: { description: 'One line, shown in lists and on the homepage.' } },
    { name: 'url', label: 'Live site', type: 'text', required: true },
    { name: 'repository', type: 'text', admin: { description: 'Link to the source code, if it is public.' } },
    { name: 'cover', type: 'upload', relationTo: 'images' },
    { name: 'stack', type: 'text', hasMany: true, admin: { description: 'Technologies used. Press Enter after each one.' } },
    { name: 'challenge', type: 'textarea', localized: true, admin: { description: 'What the project had to solve.' } },
    {
      name: 'approach',
      type: 'array',
      admin: { description: 'The decisions that shaped it: what was built and why.' },
      fields: [
        { name: 'title', type: 'text', required: true, localized: true },
        { name: 'body', type: 'textarea', required: true, localized: true },
      ],
    },
    { name: 'outcome', type: 'textarea', localized: true, admin: { description: 'Where it stands now.' } },
  ],
})
