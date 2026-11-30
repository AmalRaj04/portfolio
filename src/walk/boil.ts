// The boil: a subtle hand-drawn quiver on the world line art (never on HTML text).
// feTurbulence (0.02, 2 octaves) → feDisplacementMap (scale 1.2), swapping 3 seeds at 8 fps.
// Off with prefers-reduced-motion, while the tab is hidden, and for good once the frame rate
// stays under 45 fps for 2 s. The filter region follows the camera, so only the visible part
// of the world is ever filtered.

import { BOIL } from './config';

export interface ViewRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function createBoil(target: SVGGElement, filters: SVGFilterElement[]) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let seed = 0;
  let lastSwap = 0;
  let disabled = false;

  // fps guard: smoothed frame time.
  let avgDt = 1000 / 60;
  let slowSince: number | null = null;

  const apply = () => {
    const on = !disabled && !reduce.matches && !document.hidden;
    if (on) target.setAttribute('filter', `url(#${filters[seed].id})`);
    else target.removeAttribute('filter');
    return on;
  };
  document.addEventListener('visibilitychange', apply);
  reduce.addEventListener?.('change', apply);
  apply();

  return {
    get active() {
      return !disabled && !reduce.matches && !document.hidden;
    },
    /** Call every frame with the visible world rect (world units) and the frame time. */
    update(view: ViewRect, now: number, dtMs: number) {
      if (disabled) return;

      // Guard: below 45 fps for 2 s → off for the rest of the visit.
      avgDt += (Math.min(dtMs, 250) - avgDt) * 0.1;
      if (avgDt > 1000 / BOIL.minFps) slowSince ??= now;
      else slowSince = null;
      if (slowSince !== null && now - slowSince > BOIL.guardMs) {
        disabled = true;
        apply();
        return;
      }

      if (!this.active) return;

      // Filter only what the camera sees (plus a margin for the displacement).
      const m = BOIL.margin;
      for (const f of filters) {
        f.setAttribute('x', String(Math.round(view.x - m)));
        f.setAttribute('y', String(Math.round(view.y - m)));
        f.setAttribute('width', String(Math.round(view.w + 2 * m)));
        f.setAttribute('height', String(Math.round(view.h + 2 * m)));
      }

      if (now - lastSwap >= BOIL.swapMs) {
        lastSwap = now;
        seed = (seed + 1) % filters.length;
        apply();
      }
    },
  };
}
