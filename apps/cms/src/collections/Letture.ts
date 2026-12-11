import { sortDateField } from '../fields/dates'
import { lettureLivePreview } from '../preview/live-preview'
import { archiveCollection, slugField } from './archive'

// Essays by other writers that Stefano recommends. Only a link and his own note are stored,
// never the original text, so only the note is localized.
export const Letture = archiveCollection('letture', lettureLivePreview, {
  labels: { singular: 'Reading', plural: 'Letture' },
  graphQL: { singularName: 'Lettura', pluralName: 'Letture' },
  admin: {
    description: 'Other writers’ essays worth reading, with a note on why. The site links to the original.',
    useAsTitle: 'title',
    defaultColumns: ['title', 'author', 'sortDate', '_status', 'updatedAt'],
  },
  defaultSort: '-sortDate',
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField,
    sortDateField,
    { name: 'author', type: 'text', required: true },
    { name: 'url', label: 'Link to the original', type: 'text', required: true },
    { name: 'note', type: 'textarea', localized: true, admin: { description: 'Why it matters, in your words.' } },
  ],
})
