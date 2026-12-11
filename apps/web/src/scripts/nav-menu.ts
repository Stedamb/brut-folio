// Closing behaviour for the collapsed navbar menu, which is a plain <details> so it also works without JavaScript.
// The listeners are delegated to the document and bound once, so they cover every page without per-page setup.

const MENU_SELECTOR = 'details[data-nav-menu]';

let bound = false;

const close = (menu: HTMLDetailsElement, returnFocus: boolean) => {
  if (!menu.open) return;
  menu.open = false;
  // Focus goes back to the toggle so keyboard users keep their place.
  if (returnFocus) menu.querySelector<HTMLElement>('summary')?.focus();
};

export function initNavMenu() {
  if (bound) return;
  bound = true;

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    document.querySelectorAll<HTMLDetailsElement>(MENU_SELECTOR).forEach((menu) => close(menu, true));
  });

  document.addEventListener('click', (event) => {
    const link = (event.target as Element).closest('a');
    const menu = link?.closest<HTMLDetailsElement>(MENU_SELECTOR);
    if (menu) close(menu, true);
  });
}
