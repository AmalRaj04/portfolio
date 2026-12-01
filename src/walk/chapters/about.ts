// Chapter II — About: the bench under the tree.
// Scroll-scrubbed: bench, lamp and tree draw in out of the ground as the Walker approaches (and stay
// drawn); he sits, crosses his legs and reads; scrolling within the stop turns the book's spreads;
// leaving, he closes the book and walks on. Idle: leaves drop one at a time; hovering the cat makes
// its tail flick. The margin note's arrow is laid out from the real text positions.

import { gsap } from 'gsap';
import benchSvg from '../../art/scenes/bench.svg?raw';
import { innerArt } from '../../lib/svg';
import { BENCH } from '../config';
import { chapterRange, ctx } from '../context';
import type { SiteContent } from '../../content/types';
import type { Chapter } from './types';

const SVGNS = 'http://www.w3.org/2000/svg';
const SIT = 'sit-read';

interface DrawItem {
  el: SVGGeometryElement;
  len: number;
  start: number;
  end: number;
}

let scene: SVGGElement;
let draws: DrawItem[] = [];
let wipes: { el: SVGElement; start: number; end: number }[] = [];
let shadows: SVGElement[] = [];
let drawn = 0;

let spreads: SVGGElement[] = [];
let spreadIndex = -1;
let pageLine: SVGPathElement;
let caption: HTMLElement | null = null;
let captions: string[] = [];
let sitting = false;

let leaves: SVGGElement[] = [];
let leafTimer = 0;
let leafTweens: gsap.core.Timeline[] = [];
let canopyBox: DOMRect | null = null;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const centre = (b: DOMRect) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

/** Builds the draw-in order from the file: line paths in path order; hatch and fills follow the
 *  nearest line. So final art can replace bench.svg without code changes. */
function buildDrawIn() {
  const excluded = (el: Element) => el.closest('[data-anim^="spread"], [data-anim^="leaf"]');
  const lines = Array.from(
    scene.querySelectorAll<SVGGeometryElement>('[data-part="line"] path'),
  ).filter((el) => !excluded(el));
  const n = lines.length;
  const span = 1 - BENCH.drawEach - 0.12;
  draws = lines.map((el, i) => {
    const start = n > 1 ? (i / (n - 1)) * span : 0;
    return { el, len: el.getTotalLength(), start, end: start + BENCH.drawEach };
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
  for (const el of Array.from(
    scene.querySelectorAll<SVGGeometryElement>('[data-part="hatch"] path'),
  )) {
    const near = nearest(el);
    draws.push({ el, len: el.getTotalLength(), start: near.end - 0.05, end: near.end + 0.06 });
  }
  wipes = Array.from(scene.querySelectorAll<SVGElement>('[data-part="fill"] > *')).map((el) => {
    const near = nearest(el as unknown as SVGGraphicsElement);
    return { el, start: near.end, end: near.end + 0.08 };
  });
  shadows = Array.from(scene.querySelectorAll<SVGElement>('[data-part="shadow"] > *'));
}

/** Draw-in state for k (0–1). Never undraws: passed scenes stay drawn. */
function applyDraw(t: number) {
  const k = Math.max(drawn, t);
  if (k === drawn && drawn > 0) return;
  drawn = k;
  for (const d of draws) {
    const local = clamp01((k - d.start) / (d.end - d.start));
    d.el.style.strokeDasharray = `${d.len} ${d.len}`;
    d.el.style.strokeDashoffset = `${d.len * (1 - local)}`;
  }
  for (const w of wipes) {
    const local = clamp01((k - w.start) / (w.end - w.start));
    // Solids wipe up from the ground, the drawing direction.
    w.el.style.clipPath = local >= 1 ? '' : `inset(${(100 * (1 - local)).toFixed(1)}% 0% 0% 0%)`;
  }
  const sh = clamp01((k - 0.85) / 0.15);
  for (const s of shadows) s.style.opacity = sh.toFixed(3);
}

/* ---------- reading ---------- */

function flipTo(i: number) {
  if (i === spreadIndex) return;
  const prev = spreadIndex;
  spreadIndex = i;
  spreads.forEach((s, j) => s.setAttribute('display', j === i ? 'inline' : 'none'));
  if (caption) caption.textContent = i >= 0 ? (captions[i] ?? '') : '';
  if (prev < 0 || i < 0 || ctx.reducedMotion) return;
  // A page sweeps across from the right page to the left (or back when scrolling up).
  const [tx, ty] = BENCH.page.spineTop;
  const [bx, by] = BENCH.page.spineBottom;
  const from = i > prev ? BENCH.page.right : BENCH.page.left;
  const to = i > prev ? BENCH.page.left : BENCH.page.right;
  const st = { x: from };
  pageLine.style.display = '';
  gsap.to(st, {
    x: to,
    duration: BENCH.flipS,
    ease: 'power2.inOut',
    overwrite: true,
    onUpdate: () => {
      const my = (ty + by) / 2 - 2;
      pageLine.setAttribute('d', `M${tx} ${ty} Q${st.x.toFixed(1)} ${my} ${bx} ${by}`);
    },
    onComplete: () => {
      pageLine.style.display = 'none';
    },
  });
}

function placeCaption() {
  if (!caption) return;
  const r = chapterRange('about');
  const p = ctx.toClient(r.restX + BENCH.caption.x, BENCH.caption.y);
  caption.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translateX(-50%)`;
}

function setSitting(t: number) {
  const on = t > 0.001 && t < 0.999;
  if (on !== sitting) {
    sitting = on;
    ctx.walker.setPose(on ? SIT : null, { face: 1 });
    caption?.classList.toggle('is-visible', on);
    if (!on) flipTo(-1);
  }
  if (!on) return;
  // The book is closed for a moment at each end of the stop; spreads turn in between.
  const m = BENCH.bookMargin;
  const inner = (t - m) / (1 - 2 * m);
  const i =
    inner < 0 || inner >= 1 ? -1 : Math.min(spreads.length - 1, Math.floor(inner * spreads.length));
  flipTo(i);
  placeCaption();
}

// The camera eases after the scroll settles, so the caption follows it every frame while reading.
const tickCaption = () => {
  if (sitting) placeCaption();
};

/* ---------- idle: leaves and the cat ---------- */

function dropLeaf() {
  if (!canopyBox || leaves.length === 0) return;
  const leaf = leaves[leafTweens.length % leaves.length];
  const b = canopyBox;
  const x0 = b.x + b.width * (0.15 + Math.random() * 0.7);
  const y0 = b.y + b.height * (0.55 + Math.random() * 0.35);
  const drift = 20 + Math.random() * 30;
  const spin = (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 120);
  const st = { t: 0 };
  leaf.setAttribute('display', 'inline');
  const tl = gsap.timeline({
    onComplete: () => {
      leaf.setAttribute('display', 'none');
      leafTweens = leafTweens.filter((x) => x !== tl);
    },
  });
  tl.to(st, {
    t: 1,
    duration: BENCH.leafFallS,
    ease: 'sine.in',
    onUpdate: () => {
      const x = x0 + drift * st.t + Math.sin(st.t * Math.PI * 3) * 12;
      const y = y0 + (-3 - y0) * st.t;
      leaf.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(spin * st.t).toFixed(1)} 5 0)`,
      );
    },
  });
  tl.fromTo(leaf, { opacity: 1 }, { opacity: 0, duration: 0.6 }, BENCH.leafFallS - 0.6);
  leafTweens.push(tl);
}

function flickTail(tail: SVGElement) {
  if (gsap.isTweening(tail)) return;
  const box = (tail as unknown as SVGGraphicsElement).getBBox();
  gsap
    .timeline()
    .to(tail, {
      rotation: -16,
      svgOrigin: `${box.x + box.width} ${box.y + 2}`,
      duration: 0.18,
      ease: 'power2.out',
    })
    .to(tail, { rotation: 0, duration: 0.45, ease: 'power2.inOut' });
}

/* ---------- the margin note ---------- */

function layoutNote() {
  const block = document.querySelector<HTMLElement>('[data-chapter-text="about"]');
  const note = block?.querySelector<HTMLElement>('.margin-note');
  const arrow = block?.querySelector<SVGSVGElement>('.note-arrow');
  const anchor = block?.querySelector<HTMLElement>('.anchor');
  if (!block || !note || !arrow || !anchor) return;
  const b = block.getBoundingClientRect();
  // Aim at the piece of the phrase nearest the note: the line fragment reaching furthest right.
  const rects = Array.from(anchor.getClientRects());
  const target = rects.reduce<DOMRect | null>(
    (best, r) => (!best || r.right > best.right ? r : best),
    null,
  );
  if (!target || b.width === 0) return;

  const fitsRight = b.right + note.offsetWidth + 56 < window.innerWidth;
  const tx = target.right - b.left;
  const ty = target.top - b.top;
  let nx: number;
  let ny: number;
  if (fitsRight) {
    nx = b.width + 28;
    ny = ty - note.offsetHeight - 18;
  } else {
    nx = Math.max(0, Math.min(b.width - note.offsetWidth, tx - note.offsetWidth / 2));
    ny = b.height + 12;
  }
  note.style.left = `${nx}px`;
  note.style.top = `${ny}px`;

  // A hand-drawn arrow from the note, arcing over the text, landing on the end of the phrase.
  const sx = fitsRight ? nx - 4 : nx + note.offsetWidth / 2;
  const sy = fitsRight ? ny + note.offsetHeight * 0.6 : ny - 2;
  const ex = tx - 2;
  const ey = fitsRight ? ty - 3 : target.bottom - b.top + 4;
  const cx = fitsRight ? ex + (sx - ex) * 0.35 : (sx + ex) / 2 + 24;
  const cy = fitsRight ? Math.min(sy, ey) - 22 : (sy + ey) / 2;
  const ang = Math.atan2(ey - cy, ex - cx);
  const h = 7;
  const a1 = [ex - h * Math.cos(ang - 0.45), ey - h * Math.sin(ang - 0.45)];
  const a2 = [ex - h * Math.cos(ang + 0.45), ey - h * Math.sin(ang + 0.45)];
  const f = (v: number) => v.toFixed(1);
  arrow
    .querySelector('path')
    ?.setAttribute(
      'd',
      `M${f(sx)} ${f(sy)} Q${f(cx)} ${f(cy)} ${f(ex)} ${f(ey)} M${f(a1[0])} ${f(a1[1])} L${f(ex)} ${f(ey)} L${f(a2[0])} ${f(a2[1])}`,
    );
}

export const about: Chapter = {
  id: 'about',
  restLabel: 'rest-about',

  mount(world, content: SiteContent) {
    const r = chapterRange('about');
    scene = document.createElementNS(SVGNS, 'g');
    scene.setAttribute('class', 'scene scene-bench');
    scene.setAttribute('transform', `translate(${r.restX - BENCH.walkerX} 0)`);
    scene.innerHTML = innerArt(benchSvg);
    world.appendChild(scene);

    // Book spreads in content order; each names its vignette in bench.svg (anim-<art>).
    captions = content.about.bookSpreads.map((s) => s.caption);
    spreads = content.about.bookSpreads
      .map((s) => scene.querySelector<SVGGElement>(`[data-anim="${s.art}"]`))
      .filter((g): g is SVGGElement => g !== null);
    scene
      .querySelectorAll<SVGGElement>('[data-anim^="spread"]')
      .forEach((g) => g.setAttribute('display', 'none'));
    pageLine = document.createElementNS(SVGNS, 'path');
    pageLine.style.display = 'none';
    scene.querySelector('[data-part="line"]')?.appendChild(pageLine);
    caption = document.querySelector<HTMLElement>('.book-caption');

    leaves = Array.from(scene.querySelectorAll<SVGGElement>('[data-anim^="leaf"]'));
    leaves.forEach((l) => l.setAttribute('display', 'none'));
    canopyBox = scene.querySelector<SVGGraphicsElement>('[data-anim="canopy"]')?.getBBox() ?? null;

    const tail = scene.querySelector<SVGElement>('[data-anim="cat-tail"]');
    const cat = scene.querySelector<SVGElement>('[data-anim="cat-body"]');
    if (cat && tail) {
      cat.style.pointerEvents = 'all';
      tail.style.pointerEvents = 'all';
      cat.setAttribute('data-interactive', '');
      tail.setAttribute('data-interactive', '');
      cat.addEventListener('pointerenter', () => flickTail(tail));
      tail.addEventListener('pointerenter', () => flickTail(tail));
    }

    buildDrawIn();
    applyDraw(ctx.reducedMotion ? 1 : 0);

    layoutNote();
    document.fonts?.ready.then(layoutNote);
    window.addEventListener('resize', layoutNote);
  },

  timeline() {
    const r = chapterRange('about');
    const tl = gsap.timeline();
    const draw = { t: 0 };
    tl.to(
      draw,
      { t: 1, duration: r.hold[0] - r.p0, ease: 'none', onUpdate: () => applyDraw(draw.t) },
      0,
    );
    const sit = { t: 0 };
    tl.to(
      sit,
      { t: 1, duration: r.hold[1] - r.hold[0], ease: 'none', onUpdate: () => setSitting(sit.t) },
      r.hold[0] - r.p0,
    );
    return tl;
  },

  idle: {
    start() {
      layoutNote();
      gsap.ticker.add(tickCaption);
      if (ctx.reducedMotion) return;
      window.clearInterval(leafTimer);
      leafTimer = window.setInterval(dropLeaf, BENCH.leafEveryS * 1000);
    },
    stop() {
      gsap.ticker.remove(tickCaption);
      window.clearInterval(leafTimer);
      leafTweens.forEach((t) => t.kill());
      leafTweens = [];
      leaves.forEach((l) => l.setAttribute('display', 'none'));
    },
  },
};
