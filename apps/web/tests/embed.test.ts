import { describe, expect, it } from 'vitest';
import { embedFor } from '../src/lib/embed';

describe('embedFor', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?t=3', 'youtube', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ'],
    ['https://vimeo.com/76979871', 'vimeo', '76979871'],
  ])('reads %s', (input, provider, id) => {
    expect(embedFor(input)).toMatchObject({ provider, id });
  });

  it('returns null for a link that is not a supported video or has a malformed id', () => {
    expect(embedFor('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(embedFor('https://www.youtube.com/watch?v=short')).toBeNull();
    expect(embedFor('https://vimeo.com/not-a-number')).toBeNull();
    expect(embedFor('javascript:alert(1)')).toBeNull();
    expect(embedFor(undefined)).toBeNull();
  });

  it('builds the iframe address on the privacy host from the id only, never echoing the input', () => {
    const youtube = embedFor('https://www.youtube.com/watch?v=dQw4w9WgXcQ&autoplay=1&list=evil')!;
    expect(youtube.src).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    const vimeo = embedFor('https://vimeo.com/76979871?autoplay=1#t=2')!;
    expect(vimeo.src).toBe('https://player.vimeo.com/video/76979871?dnt=1');
    for (const embed of [youtube, vimeo]) {
      expect(embed.src).not.toContain('autoplay');
      expect(embed.src).not.toContain('evil');
    }
  });

  it('offers the video on its own site for visitors without JavaScript', () => {
    expect(embedFor('https://youtu.be/dQw4w9WgXcQ')!.watchUrl).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(embedFor('https://vimeo.com/76979871')!.watchUrl).toBe('https://vimeo.com/76979871');
  });
});
