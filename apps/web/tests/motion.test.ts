// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let reducedMotion = false;
let playing: Set<HTMLMediaElement>;
/** Reports a video as scrolled into or out of view, as the real observer would. */
let scroll: (video: Element, isIntersecting: boolean) => void;

const PAGE = `
  <button type="button" data-motion-toggle data-pause="Ferma il movimento" data-play="Avvia il movimento" hidden></button>
  <div data-cover>
    <video data-lazy-video></video>
    <button type="button" data-cover-play data-play="Riproduci" data-pause="Pausa"><span data-cover-label>Riproduci</span></button>
  </div>`;

// Fresh modules each time, so every load is a new page: the document listeners of earlier ones are removed.
let removeListeners: (() => void)[] = [];
const unload = () => {
  removeListeners.forEach((remove) => remove());
  removeListeners = [];
};

const load = async () => {
  unload();
  vi.resetModules();
  const motion = await import('../src/scripts/motion');
  const lazy = await import('../src/scripts/lazy-video');
  motion.initMotionControl();
  lazy.initLazyVideos();
  return motion;
};

const toggle = () => document.querySelector<HTMLButtonElement>('[data-motion-toggle]')!;
const video = () => document.querySelector('video')!;

beforeEach(() => {
  localStorage.clear();
  reducedMotion = false;
  playing = new Set();
  const add = document.addEventListener.bind(document);
  vi.spyOn(document, 'addEventListener').mockImplementation((type, listener, options) => {
    add(type, listener, options);
    removeListeners.push(() => document.removeEventListener(type, listener, options));
  });
  document.body.innerHTML = PAGE;
  vi.spyOn(window, 'matchMedia').mockImplementation(
    () => ({ matches: reducedMotion, addEventListener: () => {} }) as unknown as MediaQueryList,
  );
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) {
    playing.add(this);
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
    playing.delete(this);
  });
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) {
    return !playing.has(this);
  });
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: unknown[]) => void) {
        scroll = (target, isIntersecting) => callback([{ target, isIntersecting }]);
      }
      observe() {}
      unobserve() {}
    },
  );
});

afterEach(() => {
  unload();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('motion control', () => {
  it('plays on screen by default and offers to pause', async () => {
    await load();
    scroll(video(), true);
    expect(playing.has(video())).toBe(true);
    expect(toggle().hidden).toBe(false);
    expect(toggle().textContent).toBe('Ferma il movimento');
    expect(document.documentElement.dataset.motion).toBe('playing');
  });

  it('stays paused through scrolling and a reload once paused', async () => {
    await load();
    scroll(video(), true);
    toggle().click();
    expect(playing.size).toBe(0);
    scroll(video(), false);
    scroll(video(), true);
    expect(playing.size).toBe(0);
    expect(localStorage.getItem('motion')).toBe('paused');

    document.body.innerHTML = PAGE;
    await load();
    scroll(video(), true);
    expect(playing.size).toBe(0);
    expect(toggle().textContent).toBe('Avvia il movimento');
  });

  it('does not autoplay with reduced motion, but lets the reader start motion', async () => {
    reducedMotion = true;
    await load();
    scroll(video(), true);
    expect(playing.size).toBe(0);
    expect(document.documentElement.dataset.motion).toBe('paused');
    toggle().click();
    expect(playing.has(video())).toBe(true);
    expect(localStorage.getItem('motion')).toBe('playing');
  });

  it('starts one cover by hand while motion is paused', async () => {
    reducedMotion = true;
    await load();
    scroll(video(), true);
    document.querySelector<HTMLButtonElement>('[data-cover-play]')!.click();
    expect(playing.has(video())).toBe(true);
    video().dispatchEvent(new Event('play'));
    expect(document.querySelector('[data-cover-label]')!.textContent).toBe('Pausa');
    scroll(video(), false);
    scroll(video(), true);
    expect(playing.has(video())).toBe(true);
  });

  it('still works when storage is unavailable', async () => {
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const motion = await load();
    motion.setMotionPaused(true);
    expect(motion.motionPaused()).toBe(true);
    expect(toggle().textContent).toBe('Avvia il movimento');
  });
});
