import { describe, expect, it } from 'vitest'
import { FEED_TAG, LAYOUT_TAG, docTag, listTag, localeTag, mediaTag } from '../src/cache-tags'

describe('cache tags', () => {
  it('builds one tag per document from its id, never from the slug', () => {
    expect(docTag('projects', 7)).toBe('projects:7')
    expect(docTag('websites', 'abc')).toBe('websites:abc')
  })

  it('keeps documents of different kinds apart when their ids collide', () => {
    expect(docTag('projects', 3)).not.toBe(docTag('websites', 3))
  })

  it('builds one list tag per kind', () => {
    expect(listTag('video-entries')).toBe('list:video-entries')
    expect(listTag('projects')).not.toBe(listTag('posts'))
  })

  it('keeps image and video ids apart', () => {
    expect(mediaTag('images', 3)).toBe('media:images:3')
    expect(mediaTag('videos', 3)).toBe('media:videos:3')
  })

  it('builds locale tags', () => {
    expect(localeTag('it')).toBe('locale:it')
    expect(localeTag('en')).toBe('locale:en')
  })

  it('uses separate tags for the feed and the layout', () => {
    expect(new Set([FEED_TAG, LAYOUT_TAG]).size).toBe(2)
  })

  it('never contains a comma, which the Vercel tag header uses as separator', () => {
    for (const tag of [FEED_TAG, LAYOUT_TAG, docTag('letture', 1), listTag('letture'), mediaTag('images', 1), localeTag('it')]) {
      expect(tag).not.toContain(',')
    }
  })
})
