// The paraglider at the end of Chapter III. When he jumps off the ledge the canopy draws itself
// above him and fills; he drifts down through uneven air, the rig rocking with it; as he lands the
// canopy settles behind him and undraws. Everything follows his distance along the path
// (so it runs backwards when you scroll back up); nothing is kept between frames except line lengths.

import { WALKER } from './config';
import { ctx } from './context';

const SVGNS = 'http://www.w3.org/2000/svg';

/**
 * Between his raised fists in the hang frame, from the frame's feet-centre (60, 360), and half the
 * gap between them (scripts/trace-walker-art.py prints these as hang_grip).
 */
const HAND = { x: (62.4 - 60) * WALKER.scale, y: (30.6 - 360) * WALKER.scale };
const GRIP = 21.5 * WALKER.scale;

/** Progress across the glide (0–1) at which each beat happens. */
const BEATS = { open: [0.02, 0.2], close: [0.9, 0.995], standDown: 0.985 } as const;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

interface Stroke {
  el: SVGPathElement;
  len: number;
  start: number;
  end: number;
}

/**
 * Placeholder paraglider art in a local frame: his hand is at (0, 0) on the risers and the canopy
 * arcs above him, seen from the front and a little below. The canopy is a crescent of cells; the
 * suspension lines fan down from its underside and run down to his two raised fists.
 */
function art() {
  const W = 200; // half span
  const crown = -262; // top of the arc, above the hand
  const sag = 92; // how far the tips curve down
  const r = (n: number) => Math.round(n * 10) / 10;
  const top = (s: number) => [W * s, crown + sag * s * s];
  const thick = (s: number) => 30 * (1 - 0.6 * s * s);
  const bot = (s: number) => {
    const [x, y] = top(s);
    return [x * 0.985, y + thick(s)];
  };
  const curve = (f: (s: number) => number[], s0 = -1, s1 = 1, n = 36) =>
    'M' +
    Array.from({ length: n + 1 }, (_, i) => {
      const [x, y] = f(s0 + ((s1 - s0) * i) / n);
      return `${r(x)} ${r(y)}`;
    }).join(' L');

  const edges = [curve(top), curve(bot)];
  const tips = [-1, 1].map((s) => {
    const a = top(s);
    const b = bot(s);
    return `M${r(a[0])} ${r(a[1])} Q${r(a[0] + s * 8)} ${r((a[1] + b[1]) / 2)} ${r(b[0])} ${r(b[1])}`;
  });
  // Cell seams across the canopy's thickness.
  const cells: string[] = [];
  const CELLS = 14;
  for (let k = 1; k < CELLS; k++) {
    const s = -1 + (2 * k) / CELLS;
    const a = top(s);
    const b = bot(s);
    cells.push(`M${r(a[0])} ${r(a[1])} L${r(b[0])} ${r(b[1])}`);
  }
  // Suspension lines: from the underside down to the two risers, outer lines first.
  const lines: string[] = [];
  for (const s of [0.94, 0.68, 0.4, 0.14]) {
    for (const side of [-1, 1]) {
      const [x, y] = bot(side * s);
      const rx = side * GRIP;
      lines.push(`M${r(x)} ${r(y)} Q${r(x * 0.35 + rx)} ${r(y * 0.45)} ${rx} 0`);
    }
  }
  // Every other cell near each tip is shaded with hatching.
  const hatch: string[] = [];
  for (const k of [1, 3, 10, 12]) {
    const s0 = -1 + (2 * k) / CELLS;
    const s1 = -1 + (2 * (k + 1)) / CELLS;
    for (let j = 1; j < 4; j++) {
      const s = s0 + ((s1 - s0) * j) / 4;
      const a = top(s);
      const b = bot(s);
      hatch.push(`M${r(a[0] + 2)} ${r(a[1] + 3)} L${r(b[0] - 2)} ${r(b[1] - 3)}`);
    }
  }
  return { canopy: [...edges, ...tips, ...cells], lines, hatch };
}

export function createChute(scenes: SVGGElement) {
  const a = art();
  const g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('class', 'scene paraglider');
  g.style.display = 'none';
  const P = (d: string) => `<path d="${d}"/>`;
  g.innerHTML =
    `<g data-part="line">${a.canopy.map(P).join('')}</g>` +
    `<g data-part="hatch">${a.lines.map(P).join('')}<path d="${a.hatch.join(' ')}"/></g>`;
  // A red ribbon tied to the far wingtip, as if a strand of his scarf came along for the ride.
  const ribbonG = document.createElementNS(SVGNS, 'g');
  ribbonG.setAttribute('data-anim', 'thread-ribbon');
  const ribbon = document.createElementNS(SVGNS, 'path');
  ribbonG.appendChild(ribbon);
  g.appendChild(ribbonG);
  scenes.appendChild(g);
  const TIE = { x: -199, y: -156 };
  const ribbonPath = (len: number, now: number) => {
    const pts: string[] = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      const wave = ctx.reducedMotion ? 0 : Math.sin(now / 170 - s * 7) * 9 * s;
      const x = TIE.x - len * s;
      const y = TIE.y + len * 0.28 * s * s + wave;
      pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return `M${pts.join(' L')}`;
  };

  // Draw order: the canopy's two edges sweep across, the cells stitch in from the middle out,
  // then the lines run down to his hands and the tip cells shade in.
  const nc = a.canopy.length;
  const nl = a.lines.length;
  const strokes: Stroke[] = Array.from(g.querySelectorAll<SVGPathElement>('[data-part] path')).map(
    (el, i) => {
      let start: number;
      let span: number;
      if (i < 2) [start, span] = [i * 0.08, 0.42];
      else if (i < 4) [start, span] = [0.38, 0.12];
      else if (i < nc) {
        const k = i - 4;
        const fromMid = Math.abs(k - (nc - 5) / 2) / ((nc - 5) / 2);
        [start, span] = [0.3 + 0.25 * fromMid, 0.12];
      } else if (i < nc + nl) [start, span] = [0.55 + ((i - nc) / nl) * 0.25, 0.2];
      else [start, span] = [0.8, 0.2];
      return { el, len: el.getTotalLength(), start, end: start + span };
    },
  );
  const draw = (f: number) => {
    for (const s of strokes) {
      const local = clamp01((f - s.start) / (s.end - s.start));
      s.el.style.strokeDasharray = `${s.len} ${s.len}`;
      s.el.style.strokeDashoffset = `${s.len * (1 - local)}`;
    }
  };
  draw(0);

  /** The rig's bank at path distance d (interpolated from the layout's samples). */
  const tiltAt = (d: number) => {
    const t = ctx.stairs?.descent.tilt ?? [];
    if (t.length < 2 || d <= t[0].d) return 0;
    if (d >= t[t.length - 1].d) return 0;
    let lo = 0;
    let hi = t.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (t[mid].d <= d) lo = mid;
      else hi = mid;
    }
    const k = (d - t[lo].d) / (t[hi].d - t[lo].d || 1);
    return t[lo].a + (t[hi].a - t[lo].a) * k;
  };

  let inAir = false;

  const off = () => {
    g.style.display = 'none';
    if (inAir) {
      ctx.walker.setPose(null);
      ctx.walker.setTilt(0);
    }
    inAir = false;
  };

  return {
    /** d = distance along the path, (x, y) = where his feet are, now = ms. */
    update(d: number, x: number, y: number, now: number) {
      const stairs = ctx.stairs;
      if (!stairs) return;
      const { d0, d1 } = stairs.descent;
      const u = d1 > d0 ? (d - d0) / (d1 - d0) : -1;
      if (!(u > 0 && u < BEATS.standDown)) {
        off();
        return;
      }
      if (!inAir) {
        inAir = true;
        ctx.walker.setPose('hang', { face: 1 });
      }

      const opening = ramp(u, BEATS.open[0], BEATS.open[1]);
      const closing = ramp(u, BEATS.close[0], BEATS.close[1]);
      const f = opening * (1 - closing);
      // A slow bob on top of the path's bank, as the air lifts and drops the wing.
      const bob = ctx.reducedMotion ? 0 : 1.6 * Math.sin(now / 900) + 0.7 * Math.sin(now / 470 + 1);
      const angle = tiltAt(d) + bob * Math.min(opening, 1 - closing);
      ctx.walker.setTilt(angle, HAND);

      if (f <= 0) {
        g.style.display = 'none';
        return;
      }
      g.style.display = '';
      draw(f);
      // The ribbon slips out once the canopy is full and is reeled in before it folds.
      const ribbonLen = 150 * smooth(ramp(opening, 0.7, 1)) * (1 - smooth(ramp(closing, 0, 0.45)));
      ribbonG.style.display = ribbonLen > 2 ? '' : 'none';
      if (ribbonLen > 2) ribbon.setAttribute('d', ribbonPath(ribbonLen, now));
      // Opening: the canopy rises out of his hands and spreads as it fills.
      // Landing: it settles down behind him and slumps as the air goes out of it.
      const o = smooth(opening);
      const c = smooth(closing);
      const sx = (0.25 + 0.75 * o) * (1 - 0.15 * c);
      const sy = (0.45 + 0.55 * o) * (1 - 0.45 * c);
      const back = -60 * c;
      g.setAttribute(
        'transform',
        `translate(${(x + HAND.x).toFixed(1)} ${(y + HAND.y).toFixed(1)}) rotate(${angle.toFixed(2)}) translate(${back.toFixed(1)} 0) skewX(${(18 * c).toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`,
      );
    },
    /** Out of sight and upright again (used when the walk rewinds). */
    reset() {
      draw(0);
      off();
    },
  };
}
