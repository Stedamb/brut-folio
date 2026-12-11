// YouTube and Vimeo links, shared by the CMS (which refuses anything else on publish) and the
// site (which builds the iframe). The site never embeds the raw link: it parses out a validated
// id and rebuilds the address from that, so no editor input can reach an iframe `src`.

export type EmbedProvider = 'youtube' | 'vimeo'
export interface Embed {
  provider: EmbedProvider
  id: string
}

// YouTube ids are 11 characters of this alphabet. Vimeo ids are digits.
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/
const VIMEO_ID = /^\d{1,12}$/

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com'])
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'])

const youtube = (id: string | undefined): Embed | null => (id && YOUTUBE_ID.test(id) ? { provider: 'youtube', id } : null)
const vimeo = (id: string | undefined): Embed | null => (id && VIMEO_ID.test(id) ? { provider: 'vimeo', id } : null)

export function parseEmbedUrl(input: string): Embed | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.toLowerCase()
  const [first, second] = url.pathname.split('/').filter(Boolean)

  if (host === 'youtu.be') return youtube(first)
  if (YOUTUBE_HOSTS.has(host)) {
    if (first === 'watch') return youtube(url.searchParams.get('v') ?? undefined)
    if (first === 'shorts' || first === 'embed') return youtube(second)
    return null
  }
  if (host === 'player.vimeo.com') return first === 'video' ? vimeo(second) : null
  if (VIMEO_HOSTS.has(host)) return vimeo(first)
  return null
}

/** The iframe address on each provider's privacy host (no cookies before play, no tracking). */
export const embedSrc = ({ provider, id }: Embed): string =>
  provider === 'youtube' ? `https://www.youtube-nocookie.com/embed/${id}` : `https://player.vimeo.com/video/${id}?dnt=1`

/** The video on its own site, for visitors without JavaScript. */
export const embedWatchUrl = ({ provider, id }: Embed): string =>
  provider === 'youtube' ? `https://www.youtube.com/watch?v=${id}` : `https://vimeo.com/${id}`
