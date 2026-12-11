import { mcpPlugin } from '@payloadcms/plugin-mcp'
import { UnauthorizedError } from 'payload'

import { hasRole, isOwner } from '../access/roles'

// MCP endpoint at POST /api/mcp. Owner-only: key management is limited to
// the owner, and a key is refused unless the user it belongs to is the owner. Tools run the
// Local API with overrideAccess: false, so the access rules and the demo guard apply too.
// Delete is not enabled for anything. Each key also carries per-tool checkboxes (all off by
// default) that the owner ticks when creating it.

const CONTENT_HINT =
  'Text fields marked localized hold one value per language: it (Italian, the default) and en (English, falls back to Italian). ' +
  'Pass `locale: "en"` to read or write the English value; without it the Italian one is used. ' +
  'Always pass `draft: true` when creating or updating, so nothing goes live until the owner publishes it in the admin.'

export const mcp = () =>
  mcpPlugin({
    collections: {
      projects: {
        enabled: { find: true, create: true, update: true, delete: false },
        description:
          `A photo series: a shoot, trip or assignment with its gallery, shown in the Photo series section. ${CONTENT_HINT} ` +
          'The slug is not localized and must be unique. `sortDate` orders series and is required to publish. ' +
          '`items` is an ordered list of photo and video blocks that reference media by id; the FIRST item is the cover. `order` sorts the admin list (lower first).',
      },
      'video-entries': {
        enabled: { find: true, create: true, update: true, delete: false },
        description:
          `A video in the Videos section. ${CONTENT_HINT} The slug is not localized and must be unique. ` +
          '`source` is `upload` (set `file` to a video file id from the `videos` collection) or `embed` (set `embedUrl` to a YouTube or Vimeo link and `poster` to an image id); ' +
          'the side `source` does not select is cleared on save. `sortDate` is required to publish.',
      },
      websites: {
        enabled: { find: true, create: true, update: true, delete: false },
        description:
          `A website case study in the Websites section. ${CONTENT_HINT} The slug is not localized and must be unique. ` +
          '`url` is the live site, `kind` is client, personal or side, `stack` is a list of technologies, `approach` is a list of title and body points, `cover` is an image id. `sortDate` is required to publish.',
      },
      posts: {
        enabled: { find: true, create: true, update: true, delete: false },
        description:
          'One of my own written posts. Posts are not localized: `language` (it or en) is the language the post is written in, and the text is stored as is. ' +
          `The body is rich text (Lexical JSON). The slug must be unique. \`sortDate\` is required to publish. ${CONTENT_HINT}`,
      },
      letture: {
        enabled: { find: true, create: true, update: true, delete: false },
        description:
          `Another writer's essay I recommend, in the Letture section: \`title\`, \`author\`, \`url\` of the original and my \`note\` on why it matters. ` +
          `Never store the original's text. The slug must be unique. \`sortDate\` is required to publish. ${CONTENT_HINT}`,
      },
      images: {
        // Uploads need a file, which MCP tools cannot carry: media is uploaded in the admin.
        enabled: { find: true, create: false, update: true, delete: false },
        description: `An uploaded photo. Use find to look up ids for series items, website covers, posts and video posters. ${CONTENT_HINT} The alt text is localized.`,
      },
      videos: {
        // Uploads need a file, which MCP tools cannot carry: media is uploaded in the admin.
        enabled: { find: true, create: false, update: true, delete: false },
        description: `An uploaded video file. Use find to look up the id a video entry's \`file\` or a series item needs. ${CONTENT_HINT}`,
      },
    },
    globals: {
      profile: {
        enabled: { find: true, update: true },
        description:
          `My profile: name, role, bio, photo, homepage hero, clients marquee and contact details. ${CONTENT_HINT} Profile has drafts too.`,
      },
    },
    overrideApiKeyCollection: (collection) => ({
      ...collection,
      access: { ...collection.access, create: isOwner, read: isOwner, update: isOwner, delete: isOwner, unlock: isOwner },
      admin: {
        ...collection.admin,
        // Keys are owner business; everyone else doesn't see the collection at all.
        hidden: ({ user }) => !hasRole(user as { role?: string }, 'owner'),
      },
    }),
    overrideAuth: async (_req, getDefaultMcpAccessSettings) => {
      const settings = await getDefaultMcpAccessSettings()
      const user = settings.user as { role?: string } | string | number | null | undefined
      if (!user || typeof user !== 'object' || !hasRole(user, 'owner')) throw new UnauthorizedError()
      return settings
    },
  })
