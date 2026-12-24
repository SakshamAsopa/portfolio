import { flushSync } from 'react-dom';
import { withTransition } from '../lib';
import { isStill } from './motion';
import { showVisible } from './reveal';
import { clamp, glideTo, jumpTo } from './scroll';

const px = (v: string) => parseFloat(v) || 0;

/** How far the page has to be scrolled for an element to sit where its scroll margins say */
function placeOf(el: HTMLElement) {
  const root = document.documentElement;
  const y = el.getBoundingClientRect().top + scrollY - px(getComputedStyle(el).scrollMarginTop) - px(getComputedStyle(root).scrollPaddingTop);
  return clamp(y, 0, root.scrollHeight - innerHeight);
}

/** Start at a section, e.g. for a link that already carries its #name */
export function startAt(id: string) {
  const el = document.getElementById(id);
  if (el) jumpTo(placeOf(el));
}

/**
 * Go to a section. A near one glides into view. For a far one the page changes over in one soft step,
 * because racing past everything in between is only a blur. `first` runs before moving, e.g. to close a menu.
 */
export function goTo(id: string, first: () => void = () => {}) {
  const el = document.getElementById(id);
  if (!el) return;
  const way = placeOf(el) - scrollY;
  const jump = () => { first(); jumpTo(placeOf(el)); showVisible(0.6); };

  if (isStill()) flushSync(jump);
  else if (Math.abs(way) < innerHeight * 2.1) { flushSync(first); glideTo(placeOf(el)); }
  else if (typeof document.startViewTransition === 'function') {
    document.documentElement.style.setProperty('--way', String(Math.sign(way)));
    withTransition('travel', jump);
  } else { flushSync(first); scrollTo({ top: placeOf(el), behavior: 'smooth' }); }

  history.replaceState(null, '', id === 'top' ? location.pathname : `#${id}`);
}
