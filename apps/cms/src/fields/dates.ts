import type { DateField, TextField } from 'payload'

// The date every kind of work is ordered by, in section lists and in the homepage feed. It is
// required to publish but not to save a draft (drafts skip validation), which is also why the
// database column stays nullable. A migration backfills it for work that existed before.
export const sortDateField: DateField = {
  name: 'sortDate',
  label: 'Date',
  type: 'date',
  required: true,
  index: true,
  admin: {
    position: 'sidebar',
    date: { pickerAppearance: 'dayOnly' },
    description: 'The date this work is ordered by on the site.',
  },
}

// A display-only period such as "2023-2026". Ordering never reads it.
export const periodField: TextField = {
  name: 'period',
  type: 'text',
  admin: { description: 'Shown next to the title, for example "2023-2026". Free text.' },
}
