// One switch for all the motion on the page: the skyline, the marquee and the cover videos.
// The visitor's choice is remembered; without one, reduced motion means paused. The state is also
// written to <html data-motion> for the CSS (PageLayout sets it before first paint).
// Idempotent, so a live-preview swap can call initMotionControl again.

export const STORAGE_KEY = 'motion';
const CHANGE_EVENT = 'motion-change';
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

type Choice = 'paused' | 'playing';

// Kept in memory too: storage can be unavailable (private mode, blocked cookies).
let choice: Choice | undefined;
let bound = false;

const stored = (): Choice | undefined => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'paused' || value === 'playing' ? value : undefined;
  } catch {
    return undefined;
  }
};

export function motionPaused(): boolean {
  const current = choice ?? stored();
  return current ? current === 'paused' : window.matchMedia(REDUCED_QUERY).matches;
}

/** Runs `listener` every time the motion is paused or resumed. */
export function onMotionChange(listener: (paused: boolean) => void): void {
  document.addEventListener(CHANGE_EVENT, () => listener(motionPaused()));
}

// The buttons are rendered hidden (useless without JavaScript) and a morph restores that, so this re-applies all of it.
const sync = () => {
  const paused = motionPaused();
  document.documentElement.dataset.motion = paused ? 'paused' : 'playing';
  document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]').forEach((button) => {
    button.textContent = (paused ? button.dataset.play : button.dataset.pause) ?? '';
    button.hidden = false;
  });
};

const announce = () => {
  sync();
  document.dispatchEvent(new CustomEvent(CHANGE_EVENT));
};

export function setMotionPaused(paused: boolean): void {
  choice = paused ? 'paused' : 'playing';
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage unavailable: the choice lasts until the page is left.
  }
  announce();
}

export function initMotionControl(): void {
  sync();
  if (bound) return;
  bound = true;
  document.addEventListener('click', (event) => {
    if ((event.target as Element).closest('[data-motion-toggle]')) setMotionPaused(!motionPaused());
  });
  // The system setting can change while the page is open; an explicit choice still wins.
  window.matchMedia(REDUCED_QUERY).addEventListener('change', announce);
}
