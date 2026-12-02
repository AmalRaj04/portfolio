// Walk configuration: scroll weights, world positions and rest points.
// Tune numbers here; scenes and the engine read everything from this file.

export type ChapterId = 'hello' | 'about' | 'experience' | 'projects' | 'contact';

export const STAGE = { w: 1600, h: 900 } as const;

export const WALKER = {
  /** Walking size: 180 units tall = 20% of the 900-unit stage height. */
  scale: 0.5,
  stride: 140,
  frames: 8,
  idleAfterMs: 250,
  turnAfterMs: 400,
  /** Below this many world units per frame the Walker counts as standing still. */
  minSpeed: 0.05,
} as const;

export const CAMERA = {
  /** Lerp factor per 60 fps frame. */
  lerp: 0.1,
  /** Keep the Walker 35% from the left… */
  anchorX: 0.35,
  /** …and the ground at 72% from the top on flat stretches (60% on the stairs, milestone 5). */
  anchorY: 0.72,
  anchorYStairs: 0.6,
} as const;

export const SCROLL = {
  /** Scroll length of the walk in viewport heights (desktop). */
  lengthVh: 1000,
  scrub: 1,
  snap: { window: 0.03, afterMs: 300, durationS: 0.6 },
  /**
   * Soft stops: a fast wheel/trackpad scroll stops at the next chapter rest (or stair landing)
   * instead of flying past. Only the leftover momentum of that same scroll is held there: a new
   * swipe (deltas growing again), a pause of gapMs, or scrolling the other way walks on at once.
   * Steady deltas (a mouse wheel turned on purpose) also walk on after steadyEvents of them;
   * maxHoldMs is a safety cap.
   */
  gates: { enabled: true, gapMs: 150, newSwipe: 1.25, steadyEvents: 4, maxHoldMs: 4000 },
  stopJumpS: 1.6,
} as const;

/** How far ahead of the Walker the ground line is already drawn, in world units. */
export const GROUND = { lead: 420, before: 30, after: 800 } as const;

/** Chapter I: the Walker stands at 62% of the stage height (558 units) before the pull-back. */
export const HELLO = {
  portraitScale: 1.55,
  /** Pull-back progress at which he turns from the portrait to profile. */
  turnAt: 0.4,
  /** Where the red dot waits while loading, relative to his feet (world units). */
  dot: { x: -300, y: -300 },
  /** Intro timing in seconds (all of it under 4 s). */
  intro: {
    minWait: 0.5,
    /** The paper plane's looping entrance from the dot. */
    dot: 1.1,
    /** The entrance trail fading away. */
    handover: 0.4,
    /** The plane's scribble down over him, revealing him as it goes. */
    draw: 2,
    fill: 0.2,
    textDelay: 0.15,
    line: 0.5,
    stagger: 0.12,
  },
  /**
   * The scribble that reveals him, in portrait frame units (viewBox 120×360): `passes` diagonal
   * strokes from `top` to `bottom` between `left` and `right`, each `width` wide so they overlap.
   */
  reveal: { left: -12, right: 132, top: -6, bottom: 368, passes: 12, width: 52 },

  blink: { min: 4, max: 7 },
  /** The paper plane's size (× the Walker's scale). */
  plane: { flight: 1.3 },
  /**
   * Its free flight until he walks (world units at the portrait's scale): it roams an ellipse
   * `w` × `h` (half-sizes) centred at `at` from the thread's pin at his neck, at `speed` units/s,
   * turning up to about `turn` rad/s (long loops when that lasts), curving back at the edge with
   * strength `home`. The trail is `trail` points long, in `fade` pieces fading toward its tail.
   */
  orbit: {
    at: { x: -60, y: -150 },
    w: 170,
    h: 75,
    speed: 140,
    turn: 1.5,
    home: 5,
    trail: 140,
    fade: 28,
  },
  headTurnDeg: 4,
} as const;

interface ChapterSegment {
  kind: 'chapter';
  id: ChapterId;
  /** Share of total scroll, in percent. */
  share: number;
  /** World width of the segment in units. */
  length: number;
  /** Where the Walker stops inside the segment (0–1 of length). */
  restAt: number;
  /** Part of the chapter's scroll spent standing at the rest spot (0–1 of share). */
  hold: [number, number];
  /** When the chapter's HTML comes on (0–1 of share); defaults to the hold. */
  textFrom?: number;
}

/** Chapter III: its geometry comes from the number of roles in site.ts (one landing each). */
interface StairsSegment {
  kind: 'stairs';
  id: 'experience';
  share: number;
}

interface TransitSegment {
  kind: 'transit';
  id: string;
  share: number;
  length: number;
}

/** The rooftop after the stairs: slopes from the top landing down to the street. */
interface RoofSegment {
  kind: 'roof';
  id: 'rooftop';
  share: number;
}

export type Segment = ChapterSegment | StairsSegment | TransitSegment | RoofSegment;

// Shares from SPEC.md › Scroll mapping (sum = 100). Transits are about 0.6 viewport widths.
export const SEGMENTS: Segment[] = [
  { kind: 'chapter', id: 'hello', share: 8, length: 1200, restAt: 0, hold: [0, 0.5] },
  { kind: 'transit', id: 'puddle', share: 4, length: 960 },
  { kind: 'chapter', id: 'about', share: 14, length: 2200, restAt: 0.45, hold: [0.3, 0.75] },
  { kind: 'transit', id: 'birds', share: 4, length: 960 },
  { kind: 'stairs', id: 'experience', share: 30 },
  { kind: 'roof', id: 'rooftop', share: 9 },
  // The stall's frames stay up while he walks on, so its HTML is on from the arrival to the end.
  {
    kind: 'chapter',
    id: 'projects',
    share: 22,
    length: 2600,
    restAt: 0.45,
    hold: [0.3, 0.8],
    textFrom: 0.22,
  },
  { kind: 'transit', id: 'boat', share: 2, length: 960 },
  { kind: 'chapter', id: 'contact', share: 12, length: 1560, restAt: 0.55, hold: [0.45, 1] },
];

/**
 * The staircase. Treads match the climb frames (drawn for 2× these). Each flight has `steps`
 * treads and ends in a landing; flights zig-zag, and the last one always goes right so the
 * Walker steps off toward the street. stairs.svg is drawn for exactly these numbers.
 */
export const STAIRS = {
  run: 29,
  rise: 18,
  steps: 14,
  /** Flat walk from the chapter start to the first step. */
  approach: 500,
  /** Handrail height above the stair line. */
  railHeight: 80,
  /** On each landing the Walker stops this far past the last step (the next flight starts here). */
  pause: 40,
  /** Landing slab length past the last step; the banister post stands at its end. */
  landing: 150,
  /** Landing object and text card, measured outward from the last step. */
  objectAt: 100,
  cardAt: 180,
  /** Glide slope (rise over run) from the ledge down to the street: a long, lazy drift. */
  roofSlope: 0.42,
  /** The ledge past the top banister that he walks out along before he jumps. */
  ledge: 70,
  /** How high the little jump lifts him, in world units. */
  hop: 22,
  /** The glide: uneven air on the way down (a slow swell and a quicker flutter, in world units). */
  glide: { swell: 34, swells: 2.2, flutter: 9, flutters: 7 },
  /** Scroll split inside the chapter (fractions of its share). Per landing: flight, then hold. */
  split: { approach: 0.08, overview: 0.12, exit: 0.05, flight: 0.6 },
  /** Camera zoom-out for the overview beat: fit the staircase with this margin. */
  overviewMargin: 140,
} as const;

export interface Pt {
  x: number;
  y: number;
}

export interface Flight {
  /** Bottom of the flight (on the ground or the previous landing). */
  S: Pt;
  /** Top step (landing level). */
  E: Pt;
  /** Where the Walker pauses on the landing; the next flight starts here. */
  P: Pt;
  /** 1 = climbs to the right, -1 = to the left. */
  dir: 1 | -1;
}

export interface StairsGeometry {
  base: Pt;
  flights: Flight[];
  /** Banister post at the far end of the top landing, where he steps onto the roof. */
  O: Pt;
  /** Bottom of the rooftop slope, back on the street. */
  roofEnd: Pt;
  bbox: { x0: number; x1: number; y0: number; y1: number };
}

export function stairsGeometry(roles: number, x0: number): StairsGeometry {
  const fr = STAIRS.steps * STAIRS.run;
  const fh = STAIRS.steps * STAIRS.rise;
  const base = { x: x0 + STAIRS.approach, y: 0 };
  const flights: Flight[] = [];
  let S: Pt = base;
  for (let i = 0; i < roles; i++) {
    const dir: 1 | -1 = (roles - 1 - i) % 2 === 0 ? 1 : -1;
    const E = { x: S.x + dir * fr, y: S.y - fh };
    const P = { x: E.x + dir * STAIRS.pause, y: E.y };
    flights.push({ S, E, P, dir });
    S = P;
  }
  const last = flights[flights.length - 1];
  const O = last ? { x: last.E.x + STAIRS.landing, y: last.E.y } : { ...base };
  const roofEnd = { x: O.x + Math.abs(O.y) / STAIRS.roofSlope, y: 0 };
  const xs = flights.flatMap((f) => [f.S.x, f.E.x + f.dir * STAIRS.landing]).concat(base.x, O.x);
  return {
    base,
    flights,
    O,
    roofEnd,
    bbox: {
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      y0: Math.min(O.y, ...flights.map((f) => f.E.y)) - STAIRS.railHeight - 40,
      y1: 0,
    },
  };
}

export interface ChapterRange {
  id: ChapterId;
  index: number;
  /** Scroll progress where the chapter starts / ends. */
  p0: number;
  p1: number;
  /** Rest point (snap target) and the hold around it. */
  rest: number;
  hold: [number, number];
  /** When the chapter's text block is on (defaults to the hold). */
  textRange?: [number, number];
  /** World x range, and the rest point in world units. */
  x0: number;
  x1: number;
  restX: number;
  restY: number;
}

/** Chapter III's beats along the scroll. */
export interface StairsBeats {
  geometry: StairsGeometry;
  approach: [number, number];
  landings: { flight: [number, number]; hold: [number, number] }[];
  overview: [number, number];
  exit: [number, number];
  roof: [number, number];
  /** Path distances where he jumps off the ledge and where he lands on the street. */
  descent: { d0: number; d1: number; tilt: { d: number; a: number }[] };
  /** Path distance where the climb starts and where each flight starts. */
  flightD: { start: number; end: number; dir: 1 | -1 }[];
}

export interface Knot {
  p: number;
  d: number;
}

/**
 * Derived layout: the walk path (as a polyline with distances), progress → distance knots,
 * chapter ranges, rest points and the staircase. `roles` = site.experience.length.
 */
export function layout(roles: number, segments: Segment[] = SEGMENTS) {
  const total = segments.reduce((s, x) => s + x.share, 0);
  const knots: Knot[] = [{ p: 0, d: 0 }];
  const chapters: ChapterRange[] = [];
  const points: (Pt & { d: number })[] = [{ x: 0, y: 0, d: 0 }];
  let stairs: StairsBeats | null = null;
  let geometry: StairsGeometry | null = null;
  const transits: { id: string; x0: number; x1: number; p0: number; p1: number }[] = [];

  const here = () => points[points.length - 1];
  const to = (x: number, y: number) => {
    const h = here();
    points.push({ x, y, d: h.d + Math.hypot(x - h.x, y - h.y) });
    return here().d;
  };

  let p = 0;
  for (const seg of segments) {
    const share = seg.share / total;
    const p1 = p + share;
    const start = here();

    if (seg.kind === 'chapter') {
      const restX = start.x + seg.length * seg.restAt;
      const h0 = p + share * seg.hold[0];
      const h1 = p + share * seg.hold[1];
      const dRest = start.d + seg.length * seg.restAt;
      if (h0 > p) knots.push({ p: h0, d: dRest });
      knots.push({ p: h1, d: dRest });
      const dEnd = to(start.x + seg.length, 0);
      if (h1 < p1) knots.push({ p: p1, d: dEnd });
      chapters.push({
        id: seg.id,
        index: chapters.length,
        p0: p,
        p1,
        rest: seg.id === 'hello' ? 0 : (h0 + h1) / 2,
        hold: [h0, h1],
        textRange: seg.textFrom !== undefined ? [p + share * seg.textFrom, p1] : undefined,
        x0: start.x,
        x1: start.x + seg.length,
        restX,
        restY: 0,
      });
    } else if (seg.kind === 'transit') {
      knots.push({ p: p1, d: to(start.x + seg.length, 0) });
      transits.push({ id: seg.id, x0: start.x, x1: start.x + seg.length, p0: p, p1 });
    } else if (seg.kind === 'stairs') {
      const g = stairsGeometry(roles, start.x);
      geometry = g;
      const sp = STAIRS.split;
      const perRole = roles > 0 ? (1 - sp.approach - sp.overview - sp.exit) / roles : 0;
      let q = p + share * sp.approach;
      knots.push({ p: q, d: to(g.base.x, 0) });
      const landings: StairsBeats['landings'] = [];
      const flightD: StairsBeats['flightD'] = [];
      for (const f of g.flights) {
        const fStart = here().d;
        const qf = q + share * perRole * sp.flight;
        to(f.E.x, f.E.y);
        flightD.push({ start: fStart, end: here().d, dir: f.dir });
        const dP = to(f.P.x, f.P.y);
        knots.push({ p: qf, d: dP });
        const qh = q + share * perRole;
        knots.push({ p: qh, d: dP });
        landings.push({ flight: [q, qf], hold: [qf, qh] });
        q = qh;
      }
      const overview: [number, number] = [q, q + share * sp.overview];
      knots.push({ p: overview[1], d: here().d });
      const dO = to(g.O.x, g.O.y);
      knots.push({ p: p1, d: dO });
      stairs = {
        geometry: g,
        approach: [p, p + share * sp.approach],
        landings,
        overview,
        exit: [overview[1], p1],
        roof: [p1, p1],
        descent: { d0: 0, d1: 0, tilt: [] },
        flightD,
      };
      const cx = (g.bbox.x0 + g.bbox.x1) / 2;
      chapters.push({
        id: 'experience',
        index: chapters.length,
        p0: p,
        p1,
        rest: (overview[0] + overview[1]) / 2,
        hold: overview,
        textRange: [p, p1],
        x0: start.x,
        x1: g.O.x,
        restX: cx,
        restY: (g.bbox.y0 + g.bbox.y1) / 2,
      });
    } else {
      // roof: from the top of the stairs down to the street
      if (geometry) {
        // Out along the ledge, a little hop, then a long drift down under a parachute: the curve
        // eases in (the fall picks up), floats, and eases out into the landing.
        const L = { x: geometry.O.x + STAIRS.ledge, y: geometry.O.y };
        const R = geometry.roofEnd;
        const jumpD = to(L.x, L.y);
        const G = STAIRS.glide;
        const N = 160;
        // Where he is at t (0–1): an eased drop through uneven air (it fades out for the landing).
        const at = (t: number, air = true) => {
          const fall = t * t * (3 - 2 * t);
          const hop = STAIRS.hop * Math.sin(Math.PI * Math.min(1, t / 0.12));
          const calm = Math.sin(Math.PI * Math.min(1, t / 0.92));
          const lift = air
            ? (G.swell * Math.sin(2 * Math.PI * G.swells * t + 0.6) +
                G.flutter * Math.sin(2 * Math.PI * G.flutters * t)) *
              calm
            : 0;
          const x = L.x + (R.x - L.x) * t;
          const y = L.y * (1 - fall) - hop - lift;
          return { x, y: t >= 1 ? 0 : y };
        };
        // The rig rocks with the uneven air, and leans into the dive a little.
        const heading = (air: boolean) => {
          let a = 0;
          let prev = at(0, air);
          const out = [0];
          for (let i = 1; i <= N; i++) {
            const q = at(i / N, air);
            const raw = (Math.atan2(q.y - prev.y, q.x - prev.x) * 180) / Math.PI;
            a += ((((raw - a) % 360) + 540) % 360) - 180;
            out.push(a);
            prev = q;
          }
          out[0] = out[1];
          return out;
        };
        const full = heading(true);
        const base = heading(false);
        const tilt: { d: number; a: number }[] = [{ d: jumpD, a: 0 }];
        let landD = jumpD;
        for (let i = 1; i <= N; i++) {
          const q = at(i / N);
          landD = to(q.x, q.y);
          const settle = Math.min(1, (1 - i / N) / 0.06);
          const a = 0.8 * (full[i] - base[i]) + 0.25 * base[i];
          tilt.push({ d: landD, a: a * settle });
        }
        knots.push({ p: p1, d: landD });
        if (stairs) {
          stairs.roof = [p, p1];
          stairs.descent = { d0: jumpD, d1: landD, tilt };
        }
      } else {
        knots.push({ p: p1, d: to(start.x + 960, 0) });
      }
    }
    p = p1;
  }
  // The street ends where the pier begins (Chapter V); beyond it is the sea.
  const contact = chapters.find((c) => c.id === 'contact');
  const groundEndX = contact ? contact.x0 + PIER.shore : here().x;
  return {
    knots,
    chapters,
    points,
    stairs,
    transits,
    groundEndX,
    worldEndX: here().x,
    pathLength: here().d,
  };
}

/** Piecewise-linear map from scroll progress to distance along the walk path. */
export function distanceAt(knots: Knot[], p: number): number {
  if (p <= knots[0].p) return knots[0].d;
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1];
    const b = knots[i];
    if (p <= b.p) return b.p === a.p ? b.d : a.d + ((p - a.p) / (b.p - a.p)) * (b.d - a.d);
  }
  return knots[knots.length - 1].d;
}

/** The scarf tail rope (SPEC.md › The red thread). Lengths in world units, forces per 60 Hz step. */
export const THREAD = {
  points: 24,
  segment: 2.3,
  /** The last 30% fades out. */
  fade: 0.3,
  gravity: 0.11,
  damping: 0.96,
  /** Wind against movement, per unit of Walker speed. */
  drag: 0.022,
  lift: 0.01,
  maxLift: 0.08,
  /** Travelling wave along the tail (cloth flutter). */
  flutter: 0.55,
  flutterHz: 1.6,
  flutterWaves: 1.4,
  /** Walker speed (units/frame) at which the flutter is strongest. */
  flutterSpeed: 6,
  /** Idle breeze that keeps the tail lifting back a little. */
  breeze: 0.06,
  /** Share of each length correction kept out of the velocity (0 = all becomes velocity). */
  carry: 0.85,
  /** Walker speed is clamped to this (units/frame) before it becomes wind. */
  maxSpeed: 12,
  /** Cursor near the scarf: the tail flutters toward it (Chapter I detail). */
  attract: { radius: 70, force: 0.35 },
  /** A caught tail stretches this much (× its length) before it slips off. */
  catchStretch: 2.4,
  /** Where the tail leaves the wrap, relative to the neck anchor, in Walker units. */
  offset: { x: -8, y: 2 },
} as const;

/** The boil (SPEC.md › The boil). */
export const BOIL = {
  baseFrequency: 0.02,
  octaves: 2,
  scale: 1.2,
  seeds: [3, 11, 29],
  /** 125 ms = 8 fps. */
  swapMs: 125,
  minFps: 45,
  guardMs: 2000,
  /** Extra world units around the view so displaced lines are not clipped. */
  margin: 8,
} as const;

/** Cursor trail (SPEC.md › Fixed chrome). */
export const CURSOR = { trail: 20, fadeMs: 1000, opacity: 0.28 } as const;

/** Chapter II: the bench. Positions in bench.svg scene units (= world units). */
export const BENCH = {
  /** Where the Walker's feet are in bench.svg when he sits. */
  walkerX: 420,
  /** The open book's right page and spine (bench.svg units), for page flips. */
  page: { spineTop: [442, -94], spineBottom: [437, -82], right: 452, left: 430 },
  /** Where the spread caption sits, relative to the Walker's feet (world units): under the bench. */
  caption: { x: 18, y: 26 },
  /** Part of the sitting hold at each end where the book is closed. */
  bookMargin: 0.08,
  flipS: 0.3,
  leafEveryS: 3,
  leafFallS: 7,
  /** Share of the walk-in spent drawing the scene, and when shadows settle. */
  drawEach: 0.28,
} as const;

/** Chapter IV: the market stall. Positions in stall.svg units (= world units). */
export const STALL = {
  /** The Walker stands behind the counter here. */
  walkerX: 730,
  /** At the stall the camera keeps him further right, so the frames have the left of the page. */
  anchorX: 0.6,
  /** Frame width in world units; up to 3 frames per string, spread between these fractions along it. */
  frameW: 140,
  perString: 3,
  along: [0.13, 0.73],
  /** Chalkboard (the filter) and the back-room link, in stall.svg units. */
  chalk: { x: -90, y: -112 },
  backRoom: { x: 300, y: -48 },
  dropS: 1.2,
  dropStagger: 0.22,
  swayDeg: 1.5,
  /** The scene is a little darker: paper tint 4% deeper. */
  dusk: 0.04,
} as const;

/** Chapter V: the pier. Positions in pier.svg units (= world units). */
export const PIER = {
  /** The pier starts this far into the chapter (the street ends here). */
  shore: 200,
  /** He sits at the end of the pier. */
  walkerX: 658,
  anchorX: 0.3,
  lightEveryS: 4,
  waterDrift: 18,
  plane: { delayS: 0.6, foldS: 0.6, flyS: 2.6 },
  /** Paper plane outline, one line, nose toward +x (world units). */
  planeD: 'M-12 9 L14 0 L-12 -8 L-6 0 L-12 9 M-6 0 L14 0',
} as const;

/**
 * The stacked layout's figure frames (world units): each chapter's finished drawing is shown in
 * this box. Fixed at build time so the page reserves the space and nothing shifts when it fills.
 */
export function figureBox(
  id: ChapterId,
  restX: number,
  stairs: StairsBeats | null,
): { x: number; y: number; w: number; h: number } {
  switch (id) {
    case 'hello':
      return { x: restX - 150, y: -430, w: 310, h: 460 };
    case 'about':
      return { x: restX - 340, y: -560, w: 560, h: 600 };
    case 'experience': {
      if (!stairs) return { x: restX - 300, y: -300, w: 600, h: 340 };
      const b = stairs.geometry.bbox;
      return { x: b.x0 - 60, y: b.y0 - 40, w: b.x1 - b.x0 + 120, h: b.y1 - b.y0 + 80 };
    }
    case 'projects':
      return { x: restX - 920, y: -690, w: 1050, h: 720 };
    default:
      return { x: restX - 720, y: -185, w: 1150, h: 290 };
  }
}
