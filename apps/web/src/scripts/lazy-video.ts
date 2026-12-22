// Videos only download and play while at least a quarter of them is on screen, and only while motion
// is not paused (motion.ts). A video the visitor started by hand plays anyway.
// Safe to call again after the DOM changed (live preview swaps): observing an element twice is a no-op.

import { motionPaused, onMotionChange } from './motion';

const SELECTOR = 'video[data-lazy-video]';

let observer: IntersectionObserver | undefined;
let bound = false;
const onScreen = new WeakSet<HTMLVideoElement>();
const startedByHand = new WeakSet<HTMLVideoElement>();

const play = (video: HTMLVideoElement) => video.play()?.catch(() => {});

const createObserver = () =>
  new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const video = target as HTMLVideoElement;
        if (!video.isConnected) {
          observer?.unobserve(video);
        } else if (isIntersecting) {
          onScreen.add(video);
          if (startedByHand.has(video) || !motionPaused()) play(video);
        } else {
          onScreen.delete(video);
          video.pause();
        }
      }
    },
    { threshold: 0.25 },
  );

/** Plays or pauses one video at the visitor's request. */
export function toggleVideo(video: HTMLVideoElement) {
  if (video.paused) {
    startedByHand.add(video);
    play(video);
  } else {
    startedByHand.delete(video);
    video.pause();
  }
}

// The small button on a homepage cover, offered while motion is paused (section.css).
const coverButton = (video: Element) => video.closest('[data-cover]')?.querySelector<HTMLElement>('[data-cover-play]');

const labelCover = (event: Event) => {
  const video = event.target;
  if (!(video instanceof HTMLVideoElement)) return;
  const button = coverButton(video);
  const label = button?.querySelector('[data-cover-label]');
  if (button && label) label.textContent = (video.paused ? button.dataset.play : button.dataset.pause) ?? '';
};

const bind = () => {
  if (bound) return;
  bound = true;
  // Pausing stops every video, the hand-started ones too; resuming restarts only those on screen.
  onMotionChange((paused) => {
    document.querySelectorAll<HTMLVideoElement>(SELECTOR).forEach((video) => {
      startedByHand.delete(video);
      if (paused) video.pause();
      else if (onScreen.has(video)) play(video);
    });
  });
  document.addEventListener('click', (event) => {
    const video = (event.target as Element).closest('[data-cover-play]')?.closest('[data-cover]')?.querySelector('video');
    if (video) toggleVideo(video);
  });
  // Media events don't bubble: listen in the capture phase.
  document.addEventListener('play', labelCover, true);
  document.addEventListener('pause', labelCover, true);
};

export function initLazyVideos() {
  bind();
  observer ??= createObserver();
  document.querySelectorAll<HTMLVideoElement>(SELECTOR).forEach((video) => observer!.observe(video));
}
