// Composes a still Walker drawing: the frame SVG plus the red thread tied at its neck anchor.
// The scarf is never part of the frame files (SPEC.md › Walker frames).

const NECK = /<circle[^>]*id="neck"[^>]*>/;

export function neckAnchor(svg: string): { x: number; y: number; back: number; front: number } {
  const tag = svg.match(NECK)?.[0];
  if (!tag) throw new Error('Walker frame is missing <circle id="neck">');
  const x = Number(tag.match(/cx="([\d.-]+)"/)?.[1] ?? 0);
  const y = Number(tag.match(/cy="([\d.-]+)"/)?.[1] ?? 0);
  // The neck's back and front edges relative to the anchor (traced drawings carry them).
  const [back, front] = (tag.match(/data-span="([^"]+)"/)?.[1] ?? '-8 8').split(' ').map(Number);
  return { x, y, back, front };
}

/** Where the knot sits (and the live thread is pinned), relative to the neck anchor. */
export function knotAt(back: number) {
  return { x: back + 1, y: 1.5 };
}

const n = (v: number) => v.toFixed(1);

/** A slim band wound around the neck from its back edge to its front edge, a little proud of both. */
function band(back: number, front: number, top = -2.4, bottom = 4.2) {
  const L = back - 1.2;
  const R = front + 1.2;
  const w = R - L;
  return (
    `M${n(L)} ${top + 0.8} C${n(L + w * 0.3)} ${top - 1.6} ${n(L + w * 0.7)} ${top - 1.4} ${n(R)} ${top}` +
    ` C${n(R + 0.7)} ${top + 2} ${n(R + 0.7)} ${bottom - 2} ${n(R)} ${bottom}` +
    ` C${n(L + w * 0.7)} ${bottom + 2.2} ${n(L + w * 0.3)} ${bottom + 2.4} ${n(L)} ${bottom + 0.2}` +
    ` C${n(L - 0.9)} ${bottom - 1.6} ${n(L - 0.9)} ${top + 2.4} ${n(L)} ${top + 0.8} Z`
  );
}

/**
 * The red thread as a scarf in profile, relative to the neck anchor (frame units), fitted to the
 * neck's width: a slim band wound around the neck, knotted at the back where the live rope is pinned.
 */
function scarf(back: number, front: number) {
  const k = knotAt(back);
  const knot = `<circle class="wrap" cx="${n(k.x)}" cy="${n(k.y)}" r="1.6"/>`;
  return `<path class="wrap" d="${band(back, front)}"/>${knot}`;
}

/**
 * The Chapter I portrait wears no scarf: a red paper plane perches on his shoulder instead
 * (src/walk/chapters/hello.ts), and becomes the scarf when he turns to walk. The thread is pinned
 * at his left shoulder, where the neck meets it (portrait frame units).
 */
const FRONT_KNOT = { x: 50.2, y: 49.6 };

/** The still thread's end, leaving the knot and blowing back (also used by the stacked layout). */
export function tailD(back: number) {
  const k = knotAt(back);
  return `M${n(k.x)} ${n(k.y)} C${n(k.x - 8.5)} 4 ${n(k.x - 14.5)} 11 ${n(k.x - 23.5)} 12.5 C${n(k.x - 32.5)} 14 ${n(k.x - 37.5)} 6 ${n(k.x - 45.5)} 8 C${n(k.x - 50.5)} 9.5 ${n(k.x - 53.5)} 14 ${n(k.x - 57.5)} 13`;
}

/**
 * Adds the scarf at the neck anchor. On the walk the tail is a live rope, so only the wrap is drawn;
 * `front` is for a figure facing us.
 */
export function withScarf(
  svg: string,
  { tail = true, front = false }: { tail?: boolean; front?: boolean } = {},
): string {
  const { x, y, back, front: edge } = neckAnchor(svg);
  if (front) {
    // No scarf yet; the neck anchor learns where the thread is pinned (data-knot).
    const kx = FRONT_KNOT.x - x;
    const ky = FRONT_KNOT.y - y;
    return svg
      .replace(NECK, (tag) => tag.replace('<circle', `<circle data-knot="${n(kx)} ${n(ky)}"`))
      .replace('</svg>', '<g id="anim-scarf"></g></svg>');
  }
  const end = tail ? `<path class="tail" d="${tailD(back)}"/>` : '';
  const g = `<g id="anim-scarf" transform="translate(${x} ${y})">${scarf(back, edge)}${end}</g>`;
  return svg.replace('</svg>', `${g}</svg>`);
}
