// Scroll-driven draw-in for a piece of scene art, taken straight from the file:
// line paths draw in path order (each from its start, which by convention is the end nearest the
// ground or the previous object); hatching and solid fills follow the nearest line; shadows settle
// last. Passed scenes stay drawn: apply(t) never goes backwards.

export interface DrawOptions {
  /** Elements inside these are skipped (animated separately). */
  exclude?: string;
  /** Share of the whole draw that one line takes (lines overlap). */
  each?: number;
  /** Solids wipe in from this side (the drawing direction). */
  wipeFrom?: 'bottom' | 'top';
}

interface Item {
  el: SVGGeometryElement;
  len: number;
  start: number;
  end: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const centre = (b: DOMRect) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

export function drawGroup(root: Element, opts: DrawOptions = {}) {
  const each = opts.each ?? 0.28;
  const skip = (el: Element) => (opts.exclude ? el.closest(opts.exclude) : null);
  const lines = Array.from(
    root.querySelectorAll<SVGGeometryElement>('[data-part="line"] path'),
  ).filter((el) => !skip(el));
  const n = lines.length;
  const span = Math.max(0, 1 - each - 0.12);
  const draws: Item[] = lines.map((el, i) => {
    const start = n > 1 ? (i / (n - 1)) * span : 0;
    return { el, len: el.getTotalLength(), start, end: start + each };
  });

  const nearest = (el: SVGGraphicsElement) => {
    const c = centre(el.getBBox());
    let best = draws[0];
    let bestD = Infinity;
    for (const d of draws) {
      const dc = centre(d.el.getBBox());
      const dist = Math.hypot(dc.x - c.x, dc.y - c.y);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best;
  };

  if (draws.length) {
    for (const el of Array.from(
      root.querySelectorAll<SVGGeometryElement>('[data-part="hatch"] path'),
    )) {
      if (skip(el)) continue;
      const near = nearest(el);
      draws.push({ el, len: el.getTotalLength(), start: near.end - 0.05, end: near.end + 0.06 });
    }
  }
  const wipes = Array.from(root.querySelectorAll<SVGElement>('[data-part="fill"] > *'))
    .filter((el) => !skip(el))
    .map((el) => {
      const near = draws.length ? nearest(el as unknown as SVGGraphicsElement) : null;
      const start = near ? near.end : 0.8;
      return { el, start, end: start + 0.08 };
    });
  const shadows = Array.from(root.querySelectorAll<SVGElement>('[data-part="shadow"] > *')).filter(
    (el) => !skip(el),
  );

  let drawn = -1;
  const apply = (t: number) => {
    const k = Math.max(drawn, clamp01(t));
    if (k === drawn) return;
    drawn = k;
    for (const d of draws) {
      const local = clamp01((k - d.start) / (d.end - d.start));
      d.el.style.strokeDasharray = `${d.len} ${d.len}`;
      d.el.style.strokeDashoffset = `${d.len * (1 - local)}`;
    }
    for (const w of wipes) {
      const local = clamp01((k - w.start) / (w.end - w.start));
      const hidden = (100 * (1 - local)).toFixed(1);
      w.el.style.clipPath =
        local >= 1
          ? ''
          : opts.wipeFrom === 'top'
            ? `inset(0% 0% ${hidden}% 0%)`
            : `inset(${hidden}% 0% 0% 0%)`;
    }
    const sh = clamp01((k - 0.85) / 0.15);
    for (const s of shadows) s.style.opacity = sh.toFixed(3);
  };
  apply(0);
  return {
    apply,
    /** Undraw everything (only for "walk again"). */
    reset() {
      drawn = -1;
      apply(0);
    },
    get drawn() {
      return drawn;
    },
  };
}
