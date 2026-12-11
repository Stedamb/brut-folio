import { embedSrc, embedWatchUrl, parseEmbedUrl, type Embed } from '@repo/shared/embed';

// The site never puts an editor-supplied link into an iframe. It parses the link into a
// validated provider and id (shared with the CMS, which refuses anything else on publish)
// and rebuilds the address on the provider's privacy host from those two values alone.

export interface EmbedView extends Embed {
  /** The iframe address, on youtube-nocookie.com or player.vimeo.com with `dnt=1`. */
  src: string;
  /** The video on its own site, for visitors without JavaScript. */
  watchUrl: string;
}

/** Null when the link is missing, is not a YouTube or Vimeo video, or carries a malformed id. */
export function embedFor(link: string | null | undefined): EmbedView | null {
  const embed = link ? parseEmbedUrl(link) : null;
  return embed ? { ...embed, src: embedSrc(embed), watchUrl: embedWatchUrl(embed) } : null;
}
