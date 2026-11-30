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
  stopJumpS: 1.6,
} as const;

/** How far ahead of the Walker the ground line is already drawn, in world units. */
export const GROUND = { lead: 420, before: 600, after: 800 } as const;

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
}

interface TransitSegment {
  kind: 'transit';
  id: string;
  share: number;
  length: number;
}

export type Segment = ChapterSegment | TransitSegment;

// Shares from SPEC.md › Scroll mapping (sum = 100). Transits are about 0.6 viewport widths.
export const SEGMENTS: Segment[] = [
  { kind: 'chapter', id: 'hello', share: 8, length: 1200, restAt: 0, hold: [0, 0.5] },
  { kind: 'transit', id: 'puddle', share: 4, length: 960 },
  { kind: 'chapter', id: 'about', share: 14, length: 2200, restAt: 0.45, hold: [0.3, 0.75] },
  { kind: 'transit', id: 'birds', share: 4, length: 960 },
  // Flat in milestone 2; becomes the vertical staircase in milestone 5.
  { kind: 'chapter', id: 'experience', share: 30, length: 2600, restAt: 0.45, hold: [0.3, 0.8] },
  { kind: 'transit', id: 'rooftop', share: 4, length: 960 },
  { kind: 'chapter', id: 'projects', share: 22, length: 2600, restAt: 0.45, hold: [0.3, 0.8] },
  { kind: 'transit', id: 'boat', share: 2, length: 960 },
  { kind: 'chapter', id: 'contact', share: 12, length: 1560, restAt: 0.55, hold: [0.45, 1] },
];

export interface ChapterRange {
  id: ChapterId;
  index: number;
  /** Scroll progress where the chapter starts / ends. */
  p0: number;
  p1: number;
  /** Rest point (snap target) and the hold around it. */
  rest: number;
  hold: [number, number];
  /** World x range and rest x. */
  x0: number;
  x1: number;
  restX: number;
}

export interface Knot {
  p: number;
  d: number;
}

/** Derived layout: progress → distance knots, chapter ranges and rest points. */
export function layout(segments: Segment[] = SEGMENTS) {
  const total = segments.reduce((s, x) => s + x.share, 0);
  const knots: Knot[] = [{ p: 0, d: 0 }];
  const chapters: ChapterRange[] = [];
  let p = 0;
  let x = 0;
  for (const seg of segments) {
    const share = seg.share / total;
    const p1 = p + share;
    const x1 = x + seg.length;
    if (seg.kind === 'chapter') {
      const restX = x + seg.length * seg.restAt;
      const h0 = p + share * seg.hold[0];
      const h1 = p + share * seg.hold[1];
      if (h0 > p) knots.push({ p: h0, d: restX });
      knots.push({ p: h1, d: restX });
      if (h1 < p1) knots.push({ p: p1, d: x1 });
      const rest = seg.id === 'hello' ? 0 : (h0 + h1) / 2;
      chapters.push({
        id: seg.id,
        index: chapters.length,
        p0: p,
        p1,
        rest,
        hold: [h0, h1],
        x0: x,
        x1,
        restX,
      });
    } else {
      knots.push({ p: p1, d: x1 });
    }
    p = p1;
    x = x1;
  }
  return { knots, chapters, worldLength: x };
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
