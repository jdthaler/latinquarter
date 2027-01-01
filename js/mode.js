// mode.js: light or dark. The page follows the device, unless Settings says
// otherwise. index.html and the maths page set it before anything is drawn.

import { store } from './store.js';

const night = matchMedia('(prefers-color-scheme: dark)');

/** Turn the station's lights on or off, as Settings and the device say, and do
 *  whatever else in Settings is only a matter of how the page is drawn. */
export function light() {
  const { mode, motion, locks, robots } = store.settings, root = document.documentElement;
  root.dataset.mode = mode === 'auto' ? (night.matches ? 'dark' : 'light') : mode;
  root.toggleAttribute('data-still', !motion);
  root.toggleAttribute('data-no-locks', !locks);
  root.toggleAttribute('data-no-robots', !robots);
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--wall-flat').trim();
}
night.addEventListener('change', light);
