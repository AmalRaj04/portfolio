// The stacked layout (phones under 768 px, and prefers-reduced-motion everywhere): no pinned walk.
// Each chapter renders as its finished drawing above its text, in normal page flow. The drawings
// are the real scenes: chapters mount as usual, are set to their rest point, then each scene is
// cloned (with the Walker in that chapter's pose) into a figure above the chapter's text.
// On phones with motion on, the figures draw in as they arrive and the Walker walks down the page
// along a gently winding line as you scroll.

import { gsap } from 'gsap';
import { site } from '../content/site';
import { tailD } from '../lib/walker';
import { figureBox, layout, STAIRS, WALKER } from './config';
import type { ChapterId } from './config';
import { ctx } from './context';
import { drawGroup } from './draw';
import { createThread } from './thread';
import { createWalker } from './walker';
import { findWorld, groundDrawer } from './world';
import type { Chapter } from './chapters/types';
import { hello } from './chapters/hello';
import { about } from './chapters/about';

const SVGNS = 'http://www.w3.org/2000/svg';
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
/** Yields to the browser between chunks of work (keeps each task short on phones). */
const breathe = () => new Promise((r) => setTimeout(r, 0));

/** The Walker's pose and place in each chapter's figure (world units). */
function poseFor(id: ChapterId, x: number): { frame: string; x: number; y: number; scale: number } {
  const s = ctx.stairs;
  switch (id) {
    case 'hello':
      return { frame: 'portrait', x: 0, y: 0, scale: 1.1 };
    case 'about':
      return { frame: 'sit-read', x, y: 0, scale: WALKER.scale };
    case 'experience': {
      const top = s?.geometry.flights[s.geometry.flights.length - 1];
      return { frame: 'idle', x: top ? top.P.x : x, y: top ? top.P.y : 0, scale: WALKER.scale };
    }
    case 'projects':
      return { frame: 'apron', x, y: 0, scale: WALKER.scale };
    default:
      return { frame: 'sit-pier', x, y: 0, scale: WALKER.scale };
  }
}

function walkerFigure(frame: string, x: number, y: number, scale: number): SVGGElement {
  const g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`);
  g.style.setProperty('--sw', 'var(--sw-fig)');
  const src = ctx.walker.frameEl(frame);
  if (!src) return g;
  const clone = src.cloneNode(true) as SVGGElement;
  clone.removeAttribute('display');
  // A still scarf tail at the neck anchor (the live rope belongs to the walk).
  const neck = clone.querySelector('[data-anchor="neck"]');
  const scarf = clone.querySelector('[data-anim="scarf"]');
  if (neck && scarf) {
    const tail = document.createElementNS(SVGNS, 'path');
    tail.setAttribute('class', 'tail');
    const back = Number(neck.getAttribute('data-span')?.split(' ')[0] ?? -8);
    tail.setAttribute('d', tailD(back));
    scarf.appendChild(tail);
  }
  g.appendChild(clone);
  return g;
}

function figureFor(id: ChapterId, scene: SVGGElement | null, restX: number): SVGSVGElement {
  const svg = document.createElementNS(SVGNS, 'svg') as SVGSVGElement;
  svg.setAttribute('class', `art stack-figure stack-figure-${id}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const inner = document.createElementNS(SVGNS, 'g');
  svg.appendChild(inner);
  if (scene && id !== 'hello') {
    const clone = scene.cloneNode(true) as SVGGElement;
    // The figure is the chapter's own place: no falling leaves, closed-book spreads or the rooftop.
    clone
      .querySelectorAll('[data-anim^="leaf"], [data-anim^="spread"], .roof')
      .forEach((el) => el.remove());
    inner.appendChild(clone);
  }
  const pose = poseFor(id, restX);
  inner.appendChild(walkerFigure(pose.frame, pose.x, pose.y, pose.scale));
  return svg;
}

/** Frames a figure to its reserved box and adds the ground line. */
function frame(
  svg: SVGSVGElement,
  id: ChapterId,
  box: { x: number; y: number; w: number; h: number },
  groundEndX: number,
) {
  const inner = svg.firstElementChild as SVGGElement;
  const ground = document.createElementNS(SVGNS, 'g');
  ground.setAttribute('data-part', 'line');
  const line = document.createElementNS(SVGNS, 'path');
  const x1 = id === 'contact' ? Math.min(box.x + box.w, groundEndX) : box.x + box.w;
  line.setAttribute('d', `M${box.x.toFixed(1)} 0.4 L${x1.toFixed(1)} 0`);
  ground.appendChild(line);
  inner.insertBefore(ground, inner.firstChild);
  svg.setAttribute(
    'viewBox',
    `${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`,
  );
}

export async function bootStack() {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const refs = findWorld();
  const { chapters, stairs, groundEndX } = layout(site.experience.length);

  const walker = createWalker(refs.walker);
  const thread = createThread(refs.thread);
  const ground = groundDrawer(refs.ground);
  const sectionOf = (id: string) =>
    document.querySelector<HTMLElement>(`[data-chapter-text="${id}"]`);
  Object.assign(ctx, {
    svg: refs.svg,
    world: refs.world,
    scenes: refs.scenes,
    walker,
    thread,
    ground,
    chapters,
    stairs,
    // The scenes are rendered once, finished: no draw-ins or flights inside the hidden world.
    reducedMotion: true,
    goTo: (p: number) => {
      const c = [...chapters].reverse().find((r) => p >= r.p0 - 1e-6) ?? chapters[0];
      sectionOf(c.id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    },
    toClient: () => ({ x: 0, y: 0 }),
    rewind: () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }),
  });

  // Every chapter, at its rest point.
  const lazy = await Promise.all([
    import('./chapters/experience').then((m) => m.experience),
    import('./chapters/projects').then((m) => m.projects),
    import('./chapters/contact').then((m) => m.contact),
  ]);
  const mods: Chapter[] = [hello, about, ...lazy];
  for (const ch of mods) {
    const r = chapters.find((c) => c.id === ch.id)!;
    ch.mount(refs.scenes, site);
    ch.timeline().time(Math.max(0, r.rest - r.p0));
    await breathe();
  }
  await nextFrame();

  // A figure above each chapter's text.
  const sceneClass: Record<ChapterId, string> = {
    hello: 'scene-hello',
    about: 'scene-bench',
    experience: 'scene-stairs',
    projects: 'scene-stall',
    contact: 'scene-pier',
  };
  const figures: SVGSVGElement[] = [];
  for (const c of chapters) {
    const section = sectionOf(c.id);
    if (!section) continue;
    const scene = refs.scenes.querySelector<SVGGElement>(`.${sceneClass[c.id]}`);
    const fig = figureFor(c.id, scene, c.restX);
    const slot = section.querySelector<HTMLElement>('.stack-slot') ?? section;
    slot.appendChild(fig);
    frame(fig, c.id, figureBox(c.id, c.restX, stairs), groundEndX);
    figures.push(fig);
    await breathe();
  }
  root.classList.add('stack-ready');

  // Stops on the progress line scroll to their chapter; the dot follows the page.
  const dot = document.querySelector<HTMLElement>('.progress-dot');
  const counter = document.querySelector<HTMLElement>('.stop-counter');
  const ROMAN = ['i', 'ii', 'iii', 'iv', 'v'];
  document.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach((btn) => {
    btn.addEventListener('click', () =>
      sectionOf(btn.dataset.stop ?? '')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }),
    );
  });
  document.querySelectorAll<HTMLElement>('[data-go-home]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      ctx.rewind();
    }),
  );
  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    dot?.style.setProperty('--p', (scrollY / max).toFixed(4));
    let stop = 0;
    chapters.forEach((c, i) => {
      const s = sectionOf(c.id);
      if (s && s.getBoundingClientRect().top < innerHeight * 0.5) stop = i;
    });
    if (counter) counter.textContent = `${ROMAN[stop]} / ${ROMAN[chapters.length - 1]}`;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (reduced) return;

  // Phones with motion: figures draw in as they arrive…
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const d = drawGroup(e.target, { each: 0.3 });
        const st = { t: 0 };
        gsap.to(st, { t: 1, duration: 1.8, ease: 'power1.inOut', onUpdate: () => d.apply(st.t) });
      }
    },
    { threshold: 0.25 },
  );
  figures.forEach((f, i) => {
    if (i === 0) return;
    drawGroup(f, { each: 0.3 });
    io.observe(f);
  });

  // …and the Walker walks down the page along a winding line (set up once the page is idle and
  // the fonts have settled the layout).
  const idle = (fn: () => void) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(fn, { timeout: 1200 })
      : setTimeout(fn, 300);
  (document.fonts?.ready ?? Promise.resolve()).then(() => idle(() => mobileWalk(refs.walker)));
}

/** The vertical walk: an S-curve down the page; scroll walks the Walker along it. */
function mobileWalk(frameSource: SVGGElement) {
  const host = document.querySelector<HTMLElement>('.walk');
  if (!host) return;
  const svg = document.createElementNS(SVGNS, 'svg') as SVGSVGElement;
  svg.setAttribute('class', 'art mobile-walk');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(SVGNS, 'g');
  line.setAttribute('data-part', 'line');
  const path = document.createElementNS(SVGNS, 'path');
  line.appendChild(path);
  const ropeG = document.createElementNS(SVGNS, 'g');
  ropeG.setAttribute('data-anim', 'thread-mobile');
  const walkerG = document.createElementNS(SVGNS, 'g');
  walkerG.setAttribute('class', 'mobile-walker');
  frameSource
    .querySelectorAll<SVGGElement>('[data-frame^="walk"], [data-frame="idle"]')
    .forEach((f) => {
      walkerG.appendChild(f.cloneNode(true));
    });
  svg.append(line, walkerG, ropeG);
  host.prepend(svg);

  const SCALE = 0.26;
  const w = createWalker(walkerG);
  w.setScale(SCALE);
  const rope = createThread(ropeG);
  rope.setSize(SCALE / WALKER.scale);

  let samples: { y: number; len: number }[] = [];
  let total = 1;
  const build = () => {
    const W = host.clientWidth;
    const H = host.scrollHeight;
    svg.setAttribute('width', String(W));
    svg.setAttribute('height', String(H));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // S-curves that swing across only through the drawings; beside the text the line runs down
    // the gutter, so it never crosses a paragraph.
    const hostTop = host.getBoundingClientRect().top + scrollY;
    const figs = Array.from(host.querySelectorAll<SVGSVGElement>('.stack-figure')).map((f) => {
      const r = f.getBoundingClientRect();
      return { top: r.top + scrollY - hostTop, bottom: r.bottom + scrollY - hostTop };
    });
    const mx = (side: number) => (side === 0 ? 10 : W - 10);
    let side = 0;
    let y = 40;
    let d = `M${mx(side)} ${y}`;
    for (const f of figs) {
      if (f.top > y) d += ` L${mx(side)} ${f.top.toFixed(1)}`;
      const h = f.bottom - f.top;
      const other = 1 - side;
      d += ` C${mx(side)} ${(f.top + h * 0.55).toFixed(1)} ${mx(other)} ${(f.bottom - h * 0.55).toFixed(1)} ${mx(other)} ${f.bottom.toFixed(1)}`;
      side = other;
      y = f.bottom;
    }
    d += ` L${mx(side)} ${(H - 40).toFixed(1)}`;
    path.setAttribute('d', d);
    total = path.getTotalLength();
    samples = [];
    // Coarse samples are plenty (lookups interpolate); dense ones make a long task on phones.
    for (let l = 0; l <= total; l += 32) samples.push({ y: path.getPointAtLength(l).y, len: l });
    path.style.strokeDasharray = `${total} ${total}`;
  };
  build();
  let pending = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(build);
  });

  /** Path length where the line reaches page height y (binary search, then interpolate). */
  const lenAtY = (y: number) => {
    if (!samples.length) return 0;
    let lo = 0;
    let hi = samples.length - 1;
    if (y <= samples[0].y) return 0;
    if (y >= samples[hi].y) return samples[hi].len;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].y <= y) lo = mid;
      else hi = mid;
    }
    const a = samples[lo];
    const b = samples[hi];
    return a.len + ((y - a.y) / (b.y - a.y || 1)) * (b.len - a.len);
  };

  let cur = lenAtY(scrollY + innerHeight * 0.62);
  let drawn = 0;
  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(100, now - last);
    last = now;
    const goal = lenAtY(scrollY + innerHeight * 0.62);
    cur += (goal - cur) * (1 - Math.exp(-dt / 220));
    const pt = path.getPointAtLength(cur);
    // Frames advance by distance as on the desktop walk (stride scaled to his size).
    const r = w.update(cur * (WALKER.scale / SCALE), pt.x, pt.y, now);
    rope.update(r.pinX, r.pinY, r.vx * (WALKER.scale / SCALE) * 0.5, r.facing, dt);
    // The line draws itself just ahead of him.
    drawn = Math.max(drawn, cur + STAIRS.landing);
    path.style.strokeDashoffset = `${Math.max(0, total - drawn)}`;
  });
}
