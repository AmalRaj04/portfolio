// Chapter V — Contact: the pier.
// The pier and water draw in; the lighthouse appears last with its first blink. The Walker walks
// to the end and sits with his legs over the edge. The scarf's thread unwinds and folds into a red
// paper plane (one-line morph), which flies in a curve to the email address, underlines it with
// its red trail, and glides out toward the lighthouse. Then the rest of the text appears.
// Clicking the email copies it (a red "copied!" note for 1.5 s). "walk again" rewinds the walk.

import { gsap } from 'gsap';
import pierSvg from '../../art/scenes/pier.svg?raw';
import { innerArt } from '../../lib/svg';
import { PIER } from '../config';
import { chapterRange, ctx } from '../context';
import { drawGroup } from '../draw';
import type { Chapter } from './types';

const SVGNS = 'http://www.w3.org/2000/svg';
const SIT = 'sit-pier';

let scene: SVGGElement;
let draw: ReturnType<typeof drawGroup>;
let originX = 0;
let water: SVGGraphicsElement[] = [];
let light: SVGGraphicsElement | null = null;
let plane: SVGGElement;
let planePath: SVGPathElement;
let trail: SVGPathElement;
let flight: SVGPathElement;

let block: HTMLElement | null = null;
let first: HTMLElement[] = [];
let rest: HTMLElement[] = [];
let underline: SVGPathElement | null = null;

let sitting = false;
let flown = false;
let show: gsap.core.Timeline | null = null;
let lightTimer = 0;
let firstBlinkDone = false;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a || 1e-6));

function blink() {
  if (!light) return;
  gsap.fromTo(
    light,
    { opacity: 0 },
    { opacity: 1, duration: 0.18, yoyo: true, repeat: 1, repeatDelay: 0.35 },
  );
}

/** World point of a client (viewport) point. */
function toWorld(x: number, y: number) {
  const m = ctx.world.getScreenCTM();
  const pt = ctx.svg.createSVGPoint();
  pt.x = x;
  pt.y = y;
  const q = m ? pt.matrixTransform(m.inverse()) : pt;
  return { x: q.x, y: q.y };
}

function reveal(els: HTMLElement[]) {
  if (ctx.reducedMotion) {
    gsap.set(els, { opacity: 1, y: 0 });
    return;
  }
  gsap.fromTo(
    els,
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.12 },
  );
}

/** The plane: fold the scarf, fly to the email, underline it, glide out toward the lighthouse. */
function flyPlane() {
  if (flown) return;
  flown = true;
  const email = block?.querySelector<HTMLElement>('.email a');
  if (!email || ctx.reducedMotion) {
    ctx.thread.setVisible(false);
    if (underline) underline.style.strokeDashoffset = '0';
    reveal(rest);
    return;
  }
  const T = PIER.plane;
  const f = (n: number) => n.toFixed(1);
  const tl = gsap.timeline();
  show = tl;

  // 1. Unwind: the scarf's thread folds into the plane (one line morphing), near his neck.
  let start = { x: 0, y: 0 };
  tl.call(
    () => {
      start = { x: ctx.pin.x + 12, y: ctx.pin.y - 14 };
      planePath.setAttribute('d', ctx.thread.pathD() || PIER.planeD);
      plane.removeAttribute('transform');
      plane.style.display = '';
      ctx.thread.setVisible(false);
      const local = PIER.planeD.replace(
        /(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,
        (_, x, y) => `${f(start.x + Number(x))} ${f(start.y + Number(y))}`,
      );
      gsap.to(planePath, { morphSVG: { shape: local }, duration: T.foldS, ease: 'power1.inOut' });
    },
    [],
    T.delayS,
  );

  // 2. Fly (planned now that the camera has settled): the trail draws behind it and lays the
  //    underline across the email, then it glides out past the lighthouse.
  tl.call(
    () => {
      const r = email.getBoundingClientRect();
      const u0 = toWorld(r.left, r.bottom + 6);
      const u1 = toWorld(r.right, r.bottom + 6);
      const lightAt = { x: originX + 967, y: -137 };
      const out = { x: lightAt.x + 900, y: lightAt.y - 120 };
      const leg1 = `M${f(start.x)} ${f(start.y)} C${f(start.x + 90)} ${f(start.y - 200)} ${f(u0.x - 160)} ${f(u0.y + 30)} ${f(u0.x)} ${f(u0.y)}`;
      const d = `${leg1} L${f(u1.x)} ${f(u1.y)} C${f(u1.x + 140)} ${f(u1.y)} ${f(lightAt.x - 60)} ${f(lightAt.y - 80)} ${f(out.x)} ${f(out.y)}`;
      flight.setAttribute('d', d);
      trail.setAttribute('d', d);
      const total = flight.getTotalLength();
      flight.setAttribute('d', leg1);
      const l0 = flight.getTotalLength();
      flight.setAttribute('d', d);
      const l1 = l0 + Math.hypot(u1.x - u0.x, u1.y - u0.y);
      planePath.setAttribute('d', PIER.planeD);
      const planeAt = (len: number) => {
        const a = flight.getPointAtLength(len);
        const b = flight.getPointAtLength(Math.min(total, len + 2));
        const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        plane.setAttribute('transform', `translate(${f(a.x)} ${f(a.y)}) rotate(${ang.toFixed(1)})`);
      };
      planeAt(0);
      trail.style.display = '';
      trail.style.opacity = '1';
      const st = { l: 0 };
      gsap
        .timeline()
        .to(st, {
          l: total,
          duration: T.flyS,
          ease: 'power1.inOut',
          onUpdate: () => {
            planeAt(st.l);
            trail.style.strokeDasharray = `${st.l} ${total + 10}`;
            if (underline) {
              underline.style.strokeDashoffset = (1 - ramp(st.l, l0, l1)).toFixed(4);
            }
          },
        })
        .call(() => {
          plane.style.display = 'none';
          reveal(rest);
        })
        .to(trail, { opacity: 0, duration: 0.6, ease: 'power1.out' });
    },
    [],
    T.delayS + T.foldS,
  );
}

function resetPlane() {
  show?.kill();
  show = null;
  flown = false;
  plane.style.display = 'none';
  trail.style.display = 'none';
  if (underline) underline.style.strokeDashoffset = '1';
  ctx.thread.setVisible(true);
  gsap.set(rest, { opacity: 0 });
}

function update(p: number) {
  const r = chapterRange('contact');
  const [h0, h1] = r.hold;
  // Pier and water draw in on the way; the lighthouse is last and blinks once it's there.
  draw.apply(ramp(p, r.p0, h0));
  if (draw.drawn >= 1 && !firstBlinkDone) {
    firstBlinkDone = true;
    blink();
  }
  const here = p > h0 + 0.001 && p <= h1;
  if (here !== sitting) {
    sitting = here;
    ctx.walker.setPose(here ? SIT : null, { face: 1 });
    if (here) {
      reveal(first);
      flyPlane();
    } else {
      resetPlane();
    }
  }
  const mix = ramp(p, h0 - 0.02, h0);
  ctx.cameraAnchor = mix > 0 ? { x: PIER.anchorX, mix } : null;
}

const drift = () => {
  const t = performance.now() / 1000;
  water.forEach((w, i) => {
    const x = Math.sin(t * (0.12 + i * 0.03) + i * 1.3) * PIER.waterDrift;
    w.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
  });
};

async function copyEmail(e: Event) {
  const a = e.currentTarget as HTMLAnchorElement;
  const address = a.dataset.email ?? '';
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    return; // no clipboard: let the mailto link do its job
  }
  e.preventDefault();
  const note = block?.querySelector<HTMLElement>('.copied');
  if (!note) return;
  note.classList.add('is-visible');
  window.setTimeout(() => note.classList.remove('is-visible'), 1500);
}

export const contact: Chapter = {
  id: 'contact',
  restLabel: 'rest-contact',

  mount(world) {
    const r = chapterRange('contact');
    originX = r.restX - PIER.walkerX;
    scene = document.createElementNS(SVGNS, 'g');
    scene.setAttribute('class', 'scene scene-pier');
    scene.setAttribute('transform', `translate(${originX} 0)`);
    scene.innerHTML = innerArt(pierSvg);
    world.appendChild(scene);
    water = Array.from(scene.querySelectorAll<SVGGraphicsElement>('[data-anim^="water"]'));
    light = scene.querySelector<SVGGraphicsElement>('[data-anim="light"]');
    if (light) light.style.opacity = '0';
    draw = drawGroup(scene, { exclude: '[data-anim="light"]', each: 0.25 });

    // The plane and its trail live in world units, in the thread's red.
    const thread = document.createElementNS(SVGNS, 'g');
    thread.setAttribute('data-anim', 'thread-plane');
    thread.setAttribute('class', 'plane-thread');
    flight = document.createElementNS(SVGNS, 'path');
    flight.setAttribute('class', 'plane-flight');
    trail = document.createElementNS(SVGNS, 'path');
    trail.style.display = 'none';
    plane = document.createElementNS(SVGNS, 'g');
    plane.style.display = 'none';
    planePath = document.createElementNS(SVGNS, 'path');
    plane.appendChild(planePath);
    thread.append(trail, plane);
    world.append(flight, thread);

    block = document.querySelector<HTMLElement>('[data-chapter-text="contact"]');
    const kids = Array.from(block?.children ?? []) as HTMLElement[];
    first = kids.filter((k) => k.matches('.label, .title, .email'));
    rest = kids.filter((k) => !first.includes(k));
    underline = block?.querySelector<SVGPathElement>('.email-underline path') ?? null;
    block?.querySelector<HTMLAnchorElement>('.email a')?.addEventListener('click', copyEmail);
    block?.querySelector('[data-walk-again]')?.addEventListener('click', () => ctx.rewind());
    gsap.set([...first, ...rest], { opacity: 0 });
    if (ctx.reducedMotion) draw.apply(1);
  },

  timeline() {
    const r = chapterRange('contact');
    const tl = gsap.timeline();
    const st = { p: r.p0 };
    tl.to(st, { p: r.p1, duration: r.p1 - r.p0, ease: 'none', onUpdate: () => update(st.p) }, 0);
    return tl;
  },

  idle: {
    start() {
      if (ctx.reducedMotion) return;
      gsap.ticker.add(drift);
      window.clearInterval(lightTimer);
      lightTimer = window.setInterval(() => {
        if (firstBlinkDone) blink();
      }, PIER.lightEveryS * 1000);
    },
    stop() {
      gsap.ticker.remove(drift);
      window.clearInterval(lightTimer);
    },
  },

  reset() {
    draw.reset();
    firstBlinkDone = false;
    sitting = false;
    resetPlane();
    gsap.set(first, { opacity: 0 });
  },
};
