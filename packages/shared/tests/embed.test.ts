import { describe, expect, it } from 'vitest'
import { embedSrc, embedWatchUrl, parseEmbedUrl } from '../src/embed'

describe('parseEmbedUrl', () => {
  const youtube = { provider: 'youtube', id: 'dQw4w9WgXcQ' }

  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com/watch?v=dQw4w9WgXcQ&t=42s',
    'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
  ])('reads the YouTube id from %s', (url) => {
    expect(parseEmbedUrl(url)).toEqual(youtube)
  })

  it.each(['https://vimeo.com/76979871', 'https://player.vimeo.com/video/76979871?h=abc', 'https://www.vimeo.com/76979871'])(
    'reads the Vimeo id from %s',
    (url) => {
      expect(parseEmbedUrl(url)).toEqual({ provider: 'vimeo', id: '76979871' })
    },
  )

  it.each([
    '',
    'not a url',
    'https://example.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ"onload="x',
    'https://www.youtube.com/watch',
    'https://youtu.be/',
    'https://vimeo.com/channels/staffpicks',
    'https://vimeo.com/abc',
    'javascript:alert(1)',
    'https://evil.com/?u=https://youtu.be/dQw4w9WgXcQ',
  ])('rejects %s', (url) => {
    expect(parseEmbedUrl(url)).toBeNull()
  })
})

describe('embedSrc', () => {
  it('uses the privacy hosts and never the raw input', () => {
    expect(embedSrc({ provider: 'youtube', id: 'dQw4w9WgXcQ' })).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
    expect(embedSrc({ provider: 'vimeo', id: '76979871' })).toBe('https://player.vimeo.com/video/76979871?dnt=1')
  })
})

describe('embedWatchUrl', () => {
  it('links to the video on its own site', () => {
    expect(embedWatchUrl({ provider: 'youtube', id: 'dQw4w9WgXcQ' })).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    expect(embedWatchUrl({ provider: 'vimeo', id: '76979871' })).toBe('https://vimeo.com/76979871')
  })
})
