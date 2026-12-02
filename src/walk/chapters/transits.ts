// Transits: one small object on the ground between chapters, nothing else.
// The puddle shows the Walker's reflection as he passes; six birds take off as he comes near;
// a paper boat bobs in the gutter. (The rooftop between III and IV is drawn by Chapter III.)

import puddleSvg from '../../art/scenes/transit-puddle.svg?raw';
import birdsSvg from '../../art/scenes/transit-birds.svg?raw';
import boatSvg from '../../art/scenes/transit-boat.svg?raw';
import { innerArt } from '../../lib/svg';
import { ctx } from '../context';
import { drawGroup } from '../draw';

const SVGNS = 'http://www.w3.org/2000/svg';
const ART: Record<string, string> = { puddle: puddleSvg, birds: birdsSvg, boat: boatSvg };

interface Placed {
  id: string;
  x: number;
  g: SVGGElement;
  draw: ReturnType<typeof drawGroup>;
}

let placed: Placed[] = [];
let birds: {
  g: SVGGElement;
  poses: Record<string, SVGPathElement | null>;
  /** Where it sits, in the scene and in the world. */
  bx: number;
  x0: number;
  /** -1 = sitting turned to the left. */
  face: number;
  i: number;
}[] = [];
let boat: SVGGElement | null = null;

export function mountTransits(
  world: SVGGElement,
  defs: SVGDefsElement,
  list: { id: string; x0: number; x1: number }[],
) {
  placed = [];
  for (const t of list) {
    const art = ART[t.id];
    if (!art) continue;
    const x = (t.x0 + t.x1) / 2;
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', `scene transit-${t.id}`);
    g.setAttribute('transform', `translate(${x} 0)`);
    g.innerHTML = innerArt(art);
    world.appendChild(g);

    if (t.id === 'puddle') {
      // The reflection: the Walker mirrored about the ground, seen only inside the puddle.
      const shape = g.querySelector<SVGPathElement>('[data-anim="puddle"]');
      if (shape) {
        const clip = document.createElementNS(SVGNS, 'clipPath');
        clip.setAttribute('id', 'puddle-clip');
        const c = document.createElementNS(SVGNS, 'path');
        c.setAttribute('d', shape.getAttribute('d') ?? '');
        c.setAttribute('transform', `translate(${x} 0)`);
        clip.appendChild(c);
        defs.appendChild(clip);
        const refl = document.createElementNS(SVGNS, 'g');
        refl.setAttribute('class', 'reflection');
        refl.setAttribute('clip-path', 'url(#puddle-clip)');
        const use = document.createElementNS(SVGNS, 'use');
        use.setAttribute('href', '#walker');
        use.setAttribute('transform', 'scale(1 -1)');
        refl.appendChild(use);
        world.appendChild(refl);
      }
    }
    if (t.id === 'birds') {
      birds = Array.from(g.querySelectorAll<SVGGElement>('[data-anim^="bird"]')).map((b, i) => {
        const bx = Number(b.dataset.x ?? 0);
        return {
          g: b,
          i,
          bx,
          x0: x + bx,
          face: Number(b.dataset.face ?? 1),
          poses: {
            sit: b.querySelector('[data-pose="sit"]'),
            up: b.querySelector('[data-pose="up"]'),
            down: b.querySelector('[data-pose="down"]'),
          },
        };
      });
      birds.forEach((b) => showPose(b.poses, 'sit'));
    }
    if (t.id === 'boat') boat = g.querySelector<SVGGElement>('[data-anim="boat"]');
    placed.push({
      id: t.id,
      x,
      g,
      draw: drawGroup(g, { exclude: '[data-anim^="bird"]', each: 0.5 }),
    });
  }
}

function showPose(poses: Record<string, SVGPathElement | null>, name: string) {
  for (const [k, el] of Object.entries(poses))
    el?.setAttribute('display', k === name ? 'inline' : 'none');
}

/** Every frame, with the Walker's world x. */
export function updateTransits(walkerX: number, now: number) {
  for (const t of placed) {
    // Each object draws in as he approaches it (and stays drawn).
    t.draw.apply((walkerX - (t.x - 520)) / 240);
  }
  // Birds: each takes off as he comes within reach (a few start a little early or late), flapping
  // out of step with the others, up and away to the right on its own line.
  for (const b of birds) {
    const k = (b.i * 7) % 6; // 0–5, scrambled so neighbours don't match
    const f = Math.max(0, Math.min(1, (walkerX - (b.x0 - 150 - (k - 2.5) * 14)) / 360));
    if (f <= 0) {
      showPose(b.poses, 'sit');
      b.g.setAttribute('transform', `translate(${b.bx} 0)${b.face < 0 ? ' scale(-1 1)' : ''}`);
      b.g.style.opacity = '';
      continue;
    }
    const flap = Math.floor(now / (100 + k * 9) + b.i * 0.5) % 2 === 0 ? 'up' : 'down';
    showPose(b.poses, ctx.reducedMotion ? 'up' : flap);
    const dx = b.bx + f * (240 + k * 32);
    const dy = -f * f * (210 + ((k * 5) % 6) * 34) - f * 10;
    b.g.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
    b.g.style.opacity = (1 - Math.max(0, (f - 0.8) / 0.2)).toFixed(2);
  }
  // The paper boat bobs in the gutter.
  if (boat && !ctx.reducedMotion) {
    const t = now / 1000;
    boat.setAttribute(
      'transform',
      `translate(0 ${(Math.sin(t * 1.4) * 1.2).toFixed(2)}) rotate(${(Math.sin(t * 1.1) * 3).toFixed(2)} 0 8)`,
    );
  }
}

export function resetTransits() {
  placed.forEach((t) => t.draw.reset());
}
