// The world: one large SVG group in world units (origin = ground at the walk's start).
// Path builders run at build time (Astro) and the DOM lookups run in the browser.

import { GROUND } from './config';

/** Small seeded PRNG so the hand-drawn wobble is the same on every build. */
function rng(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** The ground line: never perfectly straight, a gentle wobble every ~180 units. Ends at endX
 *  (where the street meets the pier). */
export function groundPathD(endX: number, seed = 11): string {
  const rand = rng(seed);
  const x0 = -GROUND.before;
  const x1 = endX;
  let d = `M${x0} 0.6`;
  for (let x = x0 + 180; x < x1; x += 160 + rand() * 40) {
    const y = (rand() - 0.5) * 2.2;
    d += ` Q${Math.round(x - 90)} ${(y * 0.4).toFixed(1)} ${Math.round(x)} ${y.toFixed(1)}`;
  }
  return `${d} L${x1} 0`;
}

/** The hidden walk path: flat stretches, the zig-zag staircase and the rooftop slope. */
export function walkPathD(points: { x: number; y: number }[]): string {
  return `M${points.map((p) => `${Math.round(p.x * 10) / 10} ${Math.round(p.y * 10) / 10}`).join(' L')}`;
}

export interface WorldRefs {
  svg: SVGSVGElement;
  world: SVGGElement;
  scenes: SVGGElement;
  ground: SVGPathElement;
  walkPath: SVGPathElement;
  walker: SVGGElement;
  thread: SVGGElement;
  boil: SVGGElement;
  boilFilters: SVGFilterElement[];
}

export function findWorld(root: ParentNode = document): WorldRefs {
  const q = <T extends Element>(sel: string) => {
    const el = root.querySelector<T>(sel);
    if (!el) throw new Error(`walk: missing ${sel}`);
    return el;
  };
  return {
    svg: q<SVGSVGElement>('.stage-svg'),
    world: q<SVGGElement>('.world'),
    scenes: q<SVGGElement>('.scenes'),
    ground: q<SVGPathElement>('.ground'),
    walkPath: q<SVGPathElement>('.walk-path'),
    walker: q<SVGGElement>('.walker'),
    thread: q<SVGGElement>('.thread'),
    boil: q<SVGGElement>('.boil'),
    boilFilters: Array.from(root.querySelectorAll<SVGFilterElement>('filter[id^="boil-"]')),
  };
}

/**
 * Draws the ground line up to `x` (world units). The line only ever grows: passed ground stays drawn.
 * Returns a function to call each frame.
 */
export function groundDrawer(ground: SVGPathElement) {
  const len = ground.getTotalLength();
  let drawn = 0;
  ground.style.strokeDasharray = `${len} ${len}`;
  ground.style.strokeDashoffset = `${len}`;
  return {
    /** reveal (0–1) scales the drawn length: Chapter I draws the ground out from under the shoes. */
    to(x: number, reveal = 1) {
      const want = Math.min(len, (x + GROUND.before + GROUND.lead) * reveal);
      if (want <= drawn) return;
      drawn = want;
      ground.style.strokeDashoffset = `${len - drawn}`;
    },
    reset() {
      drawn = 0;
      ground.style.strokeDashoffset = `${len}`;
    },
    get drawn() {
      return drawn;
    },
    /** Set the drawn length directly (the "walk again" undraw). */
    setDrawn(v: number) {
      drawn = Math.max(0, Math.min(len, v));
      ground.style.strokeDashoffset = `${len - drawn}`;
    },
  };
}
