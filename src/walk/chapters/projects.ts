// Chapter IV — Projects: the market stall at dusk.
// The stall draws in (frame, awning, strings); the Walker goes behind the counter, ties on his
// apron and the lantern lights. The featured projects drop onto the strings one by one and swing
// to rest, then sway. Frames are real links (HTML): hover lifts them, the red thread traces the
// outline and the ink duotone turns to full colour; click morphs the frame into the project page
// (cross-document view transition) and Back flies it home. The chalkboard sign filters by tag.

import { gsap } from 'gsap';
import stallSvg from '../../art/scenes/stall.svg?raw';
import { innerArt } from '../../lib/svg';
import { STALL } from '../config';
import { chapterRange, ctx } from '../context';
import { drawGroup } from '../draw';
import type { Chapter } from './types';

const SVGNS = 'http://www.w3.org/2000/svg';
const APRON = 'apron';

interface Frame {
  el: HTMLElement;
  tags: string[];
  peg: { x: number; y: number };
  phase: number;
  drop: { y: number; a: number };
}

let scene: SVGGElement;
let draw: ReturnType<typeof drawGroup>;
let originX = 0;
let frames: Frame[] = [];
let flame: SVGPathElement | null = null;
let block: HTMLElement | null = null;
let head: HTMLElement | null = null;
let chalk: HTMLElement | null = null;
let backRoom: HTMLElement | null = null;
let dusk: HTMLElement | null = null;
let dropped = false;
let posed = false;
let p = 0;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a || 1e-6));

/** Damped pendulum: settles in about 1.2 s, no overshoot past the first swing's envelope. */
const pendulum = (t: number) => 14 * Math.exp(-3.4 * t) * Math.cos(2 * Math.PI * 1.15 * t);

function dropFrames() {
  if (dropped) return;
  dropped = true;
  frames.forEach((f, i) => {
    const delay = ctx.reducedMotion ? 0 : i * STALL.dropStagger;
    const st = { t: 0 };
    gsap.delayedCall(delay, () => f.el.classList.add('is-hung'));
    gsap.fromTo(
      f.drop,
      { y: -40 },
      { y: 0, duration: ctx.reducedMotion ? 0 : 0.28, ease: 'power2.in', delay },
    );
    gsap.to(st, {
      t: STALL.dropS,
      duration: ctx.reducedMotion ? 0 : STALL.dropS,
      ease: 'none',
      delay: delay + 0.28,
      onUpdate: () => {
        f.drop.a = ctx.reducedMotion ? 0 : pendulum(st.t);
      },
    });
    if (ctx.reducedMotion) f.el.classList.add('is-hung');
  });
}

function update(progress: number) {
  p = progress;
  const r = chapterRange('projects');
  const [h0, h1] = r.hold;
  draw.apply(ramp(p, r.p0, h0));

  // Behind the counter: apron on, lantern lit, frames drop on the first arrival.
  const here = p > h0 + 0.001 && p < h1 - 0.001;
  if (here !== posed) {
    posed = here;
    ctx.walker.setPose(here ? APRON : null, { face: 1 });
  }
  if (here) {
    flame?.classList.add('is-lit');
    dropFrames();
  }

  // Dusk and the camera anchor ease in around the stop.
  const mix = ramp(p, h0 - 0.02, h0) * (1 - ramp(p, h1, h1 + 0.02));
  ctx.cameraAnchor = mix > 0 ? { x: STALL.anchorX, mix } : null;
  dusk?.style.setProperty('opacity', (mix * STALL.dusk).toFixed(4));
  if (head) head.style.opacity = mix.toFixed(3);
}

let blockRect: DOMRect | null = null;
const measure = () => {
  blockRect = block?.getBoundingClientRect() ?? null;
};

/** Every frame: frames follow their pegs (camera lag, zoom), sway, swing. */
function place(now: number) {
  if (!block) return;
  if (!blockRect || blockRect.width === 0) measure();
  const br = blockRect;
  if (!br) return;
  const a = ctx.toClient(0, 0);
  const b = ctx.toClient(100, 0);
  const u = (b.x - a.x) / 100; // px per world unit
  block.style.setProperty('--u', u.toFixed(4));

  const t = now / 1000;
  for (const f of frames) {
    const at = ctx.toClient(f.peg.x, f.peg.y);
    const sway = ctx.reducedMotion ? 0 : Math.sin(t * 0.9 + f.phase) * STALL.swayDeg;
    const angle = f.drop.a + (f.el.classList.contains('is-hung') ? sway : 0);
    f.el.style.transform =
      `translate(${(at.x - br.left).toFixed(1)}px, ${(at.y - br.top + f.drop.y * u).toFixed(1)}px) ` +
      `translateX(-50%) rotate(${angle.toFixed(2)}deg)`;
  }
  const pin = (el: HTMLElement | null, x: number, y: number) => {
    if (!el) return;
    const q = ctx.toClient(originX + x, y);
    el.style.transform = `translate(${(q.x - br.left).toFixed(1)}px, ${(q.y - br.top).toFixed(1)}px) translate(-50%, -50%)`;
  };
  pin(chalk, STALL.chalk.x, STALL.chalk.y);
  pin(backRoom, STALL.backRoom.x, STALL.backRoom.y);

  // Lantern flicker (opacity 0.9 to 1) once lit.
  if (flame?.classList.contains('is-lit') && !ctx.reducedMotion) {
    flame.style.opacity = (0.95 + 0.05 * Math.sin(t * 11) * Math.sin(t * 3.7)).toFixed(3);
  }
}
const tick = () => place(performance.now());

function filterBy(tag: string) {
  chalk
    ?.querySelectorAll<HTMLButtonElement>('button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === tag)));
  for (const f of frames) {
    const on = tag === 'all' || f.tags.includes(tag);
    f.el.classList.toggle('is-filtered', !on);
    if (on) f.el.removeAttribute('inert');
    else f.el.setAttribute('inert', '');
  }
}

export const projects: Chapter = {
  id: 'projects',
  restLabel: 'rest-projects',

  mount(world) {
    const r = chapterRange('projects');
    originX = r.restX - STALL.walkerX;
    scene = document.createElementNS(SVGNS, 'g');
    scene.setAttribute('class', 'scene scene-stall');
    scene.setAttribute('transform', `translate(${originX} 0)`);
    scene.innerHTML = innerArt(stallSvg);
    world.appendChild(scene);
    flame = scene.querySelector<SVGPathElement>('[data-anim="flame"]');
    draw = drawGroup(scene, { exclude: '[data-anim="flame"]', each: 0.2 });

    block = document.querySelector<HTMLElement>('[data-chapter-text="projects"]');
    head = block?.querySelector<HTMLElement>('.stall-head') ?? null;
    chalk = block?.querySelector<HTMLElement>('.chalk') ?? null;
    backRoom = block?.querySelector<HTMLElement>('.back-room-link') ?? null;
    dusk = document.querySelector<HTMLElement>('.dusk');

    // Pegs: the frames are shared between the two strings (up to three on each), spread evenly
    // between the first and last fractions; a lone frame on a string hangs in the middle.
    const strings = [1, 2].map((i) =>
      scene.querySelector<SVGGeometryElement>(`[data-anim="string-${i}"]`),
    );
    const els = Array.from(block?.querySelectorAll<HTMLElement>('[data-frame-slug]') ?? []);
    const per = Math.min(STALL.perString, Math.max(1, Math.ceil(els.length / 2)));
    const [a0, a1] = STALL.along;
    frames = els.map((el, i) => {
      const row = Math.floor(i / per);
      const k = Math.min(per, els.length - row * per);
      const j = i % per;
      const s = strings[row];
      const f = k === 1 ? (a0 + a1) / 2 : a0 + ((a1 - a0) * j) / (k - 1);
      const pt = s ? s.getPointAtLength(s.getTotalLength() * f) : { x: 0, y: 0 };
      return {
        el,
        tags: (el.dataset.tags ?? '').split(' '),
        peg: { x: originX + pt.x, y: pt.y },
        phase: i * 1.7,
        drop: { y: -40, a: 0 },
      };
    });
    chalk
      ?.querySelectorAll<HTMLButtonElement>('button')
      .forEach((b) => b.addEventListener('click', () => filterBy(b.dataset.filter ?? 'all')));
    window.addEventListener('resize', measure);
    if (ctx.reducedMotion) draw.apply(1);
  },

  timeline() {
    const r = chapterRange('projects');
    const tl = gsap.timeline();
    const st = { p: r.p0 };
    tl.to(st, { p: r.p1, duration: r.p1 - r.p0, ease: 'none', onUpdate: () => update(st.p) }, 0);
    return tl;
  },

  idle: {
    start() {
      measure();
      gsap.ticker.add(tick);
    },
    stop() {
      gsap.ticker.remove(tick);
    },
  },

  reset() {
    draw.reset();
    dropped = false;
    flame?.classList.remove('is-lit');
    frames.forEach((f) => {
      f.drop.y = -40;
      f.drop.a = 0;
      f.el.classList.remove('is-hung');
    });
  },
};
