// The Walker: picks a frame by distance travelled (flip-book, no tweening), idles when still,
// and turns around after sustained reverse movement.

import { WALKER } from './config';

export function createWalker(el: SVGGElement) {
  const frames = new Map<string, SVGGElement>();
  el.querySelectorAll<SVGGElement>('[data-frame]').forEach((g) => frames.set(g.dataset.frame!, g));
  const walkNames = Array.from({ length: WALKER.frames }, (_, i) => `walk-0${i + 1}`);

  let current = '';
  let facing: 1 | -1 = 1;
  let lastD: number | null = null;
  let lastMoveAt = -Infinity;
  let reverseSince: number | null = null;

  function show(name: string) {
    if (name === current) return;
    frames.get(current)?.setAttribute('display', 'none');
    frames.get(name)?.removeAttribute('display');
    current = name;
  }

  return {
    get facing() {
      return facing;
    },
    /** d = distance along the walk path, (x, y) = point on it, now = ms timestamp. */
    update(d: number, x: number, y: number, now: number) {
      const v = lastD === null ? 0 : d - lastD;
      lastD = d;

      if (Math.abs(v) > WALKER.minSpeed) {
        lastMoveAt = now;
        const dir = v > 0 ? 1 : -1;
        if (dir !== facing) {
          reverseSince ??= now;
          if (now - reverseSince > WALKER.turnAfterMs) {
            facing = dir;
            reverseSince = null;
          }
        } else {
          reverseSince = null;
        }
      }

      if (now - lastMoveAt > WALKER.idleAfterMs) {
        show('idle');
      } else {
        // Facing left, distance decreases as he walks forward, so count it the other way.
        const steps = Math.floor(((facing * d) / WALKER.stride) * WALKER.frames);
        const i = ((steps % WALKER.frames) + WALKER.frames) % WALKER.frames;
        show(walkNames[i]);
      }

      el.setAttribute(
        'transform',
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${facing * WALKER.scale} ${WALKER.scale})`,
      );
    },
  };
}
