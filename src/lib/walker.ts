// Composes a still Walker drawing: the frame SVG plus the red scarf attached at its neck anchor.
// The scarf is never part of the frame files (SPEC.md › Walker frames).

const NECK = /<circle[^>]*id="neck"[^>]*>/;

export function neckAnchor(svg: string): { x: number; y: number } {
  const tag = svg.match(NECK)?.[0];
  if (!tag) throw new Error('Walker frame is missing <circle id="neck">');
  const x = Number(tag.match(/cx="([\d.-]+)"/)?.[1] ?? 0);
  const y = Number(tag.match(/cy="([\d.-]+)"/)?.[1] ?? 0);
  return { x, y };
}

/** The still scarf tail, relative to the neck anchor (also used by the stacked layout's figures). */
export const SCARF_TAIL_D =
  'M-8 2 C-16 4 -22 12 -30 13 C-38 14 -43 7 -50 9 C-54 10.5 -57 14 -60 13';

/** Scarf at rest in a light wind, in coordinates relative to the neck anchor. Tail blows back (left). */
const SCARF = `
  <path class="wrap" d="M-8 -5 C-4 -1 5 -1 9 -5 L10 3 C5 7.5 -5 7.5 -10 3 Z"/>
  <path class="tail" d="${SCARF_TAIL_D}"/>`;

const WRAP_ONLY = SCARF.replace(/\s*<path class="tail"[^>]*>/, '');

/** Adds the scarf at the neck anchor. On the walk the tail is a live rope, so only the wrap is drawn. */
export function withScarf(svg: string, { tail = true }: { tail?: boolean } = {}): string {
  const { x, y } = neckAnchor(svg);
  const scarf = `<g id="anim-scarf" transform="translate(${x} ${y})">${tail ? SCARF : WRAP_ONLY}</g>`;
  return svg.replace('</svg>', `${scarf}</svg>`);
}
