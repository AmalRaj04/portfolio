// Standalone Walker figures for the editorial view, generated at build time: the traced frame plus
// its scarf, with the colours embedded (page CSS cannot reach inside an <img>). Served as images so
// the browser decodes and caches them apart from the page, and rooms below the fold load lazily.
import type { APIRoute, GetStaticPaths } from 'astro';
import { withScarf } from '../../lib/walker';

// Token values from src/styles/tokens.css (an image can't read CSS variables).
const PAPER = '#f1ede6';
const INK = '#1b1b1b';
const THREAD = '#c4553f';

/** Poses the editorial view uses. */
export const FIGURE_POSES = ['portrait', 'sit-read', 'climb-03', 'apron', 'sit-pier'] as const;
/** The image's viewBox: the 120 × 360 frame plus room for the scarf tail and hanging legs. */
export const FIGURE_BOX = { x: -70, y: -40, w: 260, h: 500 } as const;

const art = import.meta.glob<string>('../../art/walker/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const STYLE = `<style>
#shadow *{fill:${INK};opacity:.12}
#fill *{fill:${INK};stroke:none}
#fill .shade{opacity:.32}
#line *{fill:none;stroke:${INK};stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#line g{stroke:none}
.paper,#fill .paper,#line .paper{fill:${PAPER}}
#anim-scarf .wrap{fill:${THREAD};stroke:none}
#anim-scarf .tail,[id^="anim-thread"] path{fill:none;stroke:${THREAD};stroke-width:2;stroke-linecap:round}
</style>`;

export const getStaticPaths: GetStaticPaths = () =>
  FIGURE_POSES.map((pose) => ({ params: { pose } }));

export const GET: APIRoute = ({ params }) => {
  const pose = String(params.pose);
  const raw = art[`../../art/walker/${pose}.svg`];
  if (!raw) return new Response('not found', { status: 404 });
  const B = FIGURE_BOX;
  const svg = withScarf(raw, { front: pose === 'portrait' })
    .replace(/viewBox="[^"]*"/, `viewBox="${B.x} ${B.y} ${B.w} ${B.h}"`)
    .replace(/<!--[\s\S]*?-->/, '')
    .replace(/(<svg[^>]*>)/, `$1${STYLE}`);
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
};
