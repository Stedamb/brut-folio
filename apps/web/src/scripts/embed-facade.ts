// Click-to-load video embeds. The page shows a poster and a play button; the provider's iframe
// is only created on click, so merely opening the page sends nothing to YouTube or Vimeo.
// Idempotent: facades bind once (tracked in a WeakSet, since a live-preview morph strips DOM markers),
// so a swap can call it again for the facades of the new DOM.

/** Added to the iframe address on click, because the visitor has just asked for the video to play. */
const AUTOPLAY_PARAM = 'autoplay=1';
const IFRAME_ALLOW = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
/** The server builds the address from a validated id; this only refuses anything else if the markup was tampered with. */
const ALLOWED_PREFIXES = ['https://www.youtube-nocookie.com/embed/', 'https://player.vimeo.com/video/'];

const bound = new WeakSet<HTMLElement>();

const load = (facade: HTMLElement) => {
  const src = facade.dataset.embedSrc ?? '';
  if (!ALLOWED_PREFIXES.some((prefix) => src.startsWith(prefix)) || facade.querySelector('iframe')) return;
  const iframe = document.createElement('iframe');
  iframe.src = `${src}${src.includes('?') ? '&' : '?'}${AUTOPLAY_PARAM}`;
  iframe.title = facade.dataset.embedTitle ?? '';
  iframe.allow = IFRAME_ALLOW;
  iframe.allowFullscreen = true;
  iframe.className = 'absolute inset-0 w-full h-full';
  // The iframe takes the place of the poster in the same box, so nothing around it moves.
  facade.replaceChildren(iframe);
  iframe.focus();
};

export function initEmbedFacades() {
  document.querySelectorAll<HTMLElement>('[data-embed-facade]').forEach((facade) => {
    if (bound.has(facade)) return;
    bound.add(facade);
    facade.querySelector('[data-embed-play]')?.addEventListener('click', () => load(facade));
  });
}
