// Chapter I — Hello: the Walker.
// Intro (once, on load): a red dot breathes while loading, then runs right drawing a red line that
// loops twice and becomes the scarf; the Walker's contour draws in from the scarf outward, the
// solids wipe in, then the text appears line by line.
// Scroll-scrubbed: the pull-back from the 62% portrait to the 20% walking profile, with the ground
// drawing out from under his shoes. Idle: scarf sway (rope breeze), blink, head turn to the cursor,
// and the scarf tail fluttering toward a nearby cursor.

import { gsap } from 'gsap';
import { HELLO, WALKER } from '../config';
import { chapterRange, ctx } from '../context';
import type { Chapter } from './types';

const SVGNS = 'http://www.w3.org/2000/svg';
const PORTRAIT = 'portrait';
const NECK = { x: 60.5, y: 55 }; // portrait.svg neck anchor, frame units

let introPath: SVGPathElement;
let dot: SVGCircleElement;
let intro: gsap.core.Timeline | null = null;
let pull = 0;

const easeInOut = gsap.parseEase('power2.inOut');

function applyPull(s: number, morph = true) {
  pull = s;
  const e = easeInOut(s);
  const scale = HELLO.portraitScale + (WALKER.scale - HELLO.portraitScale) * e;
  ctx.walker.setScale(scale);
  ctx.thread.setSize(scale / WALKER.scale);
  ctx.walker.setPose(s < HELLO.turnAt ? PORTRAIT : null, { face: 1, morph });
  ctx.groundReveal = s;
}

/** A line from the dot to the scarf pin that loops twice on the way (a prolate cycloid). */
function loopPath(ax: number, ay: number, bx: number, by: number): string {
  const pts: [number, number][] = [];
  const N = 90;
  const R = 46;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const env = Math.sin(Math.PI * t);
    const ph = 2 * Math.PI * 2 * t;
    pts.push([
      ax + (bx - ax) * t - R * Math.sin(ph) * env,
      ay + (by - ay) * t - R * (1 - Math.cos(ph)) * env,
    ]);
  }
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`;
}

function portraitParts() {
  const frame = ctx.walker.frameEl(PORTRAIT)!;
  return {
    frame,
    lines: Array.from(frame.querySelectorAll<SVGPathElement>('[data-part="line"] path')),
    fills: Array.from(frame.querySelectorAll<SVGGElement>('[data-part="fill"]')),
    shadow: Array.from(frame.querySelectorAll<SVGGElement>('[data-part="shadow"]')),
    wrap: frame.querySelector<SVGGElement>('[data-anim="scarf"]'),
    head: Array.from(
      frame.querySelectorAll<SVGGElement>('[data-anim="head"], [data-anim="head-fill"]'),
    ),
    eye: frame.querySelector<SVGCircleElement>('[data-anim="eye"]'),
  };
}

function helloLines(): Element[] {
  const block = document.querySelector('[data-chapter-text="hello"]');
  const hint = document.querySelector('.scroll-hint');
  return [...(block ? Array.from(block.children) : []), ...(hint ? [hint] : [])];
}

/** Jump straight to the end state of the intro (reduced motion, restored scroll, early scroll). */
function finishIntro() {
  if (intro) {
    intro.progress(1);
    return;
  }
  if (document.documentElement.classList.contains('intro-done')) return;
  const p = portraitParts();
  gsap.set(p.lines, { clearProps: 'strokeDasharray,strokeDashoffset' });
  gsap.set([...p.fills, ...p.shadow], { clearProps: 'clipPath,opacity' });
  if (p.wrap) gsap.set(p.wrap, { opacity: 1 });
  gsap.set(helloLines(), { opacity: 1, y: 0 });
  introPath.style.display = 'none';
  dot.style.display = 'none';
  ctx.thread.setVisible(true);
  document.documentElement.classList.add('intro-ready', 'intro-done');
}

function prepareIntro() {
  const p = portraitParts();
  gsap.set(p.lines, { drawSVG: '0%' });
  gsap.set(p.fills, { clipPath: 'inset(0% 0% 100% 0%)' });
  gsap.set(p.shadow, { opacity: 0 });
  if (p.wrap) gsap.set(p.wrap, { opacity: 0 });
  gsap.set(helloLines(), { opacity: 0 });
  ctx.thread.setVisible(false);
  document.documentElement.classList.add('intro-ready');
}

function playIntro() {
  const T = HELLO.intro;
  const p = portraitParts();
  const pin = ctx.pin;
  introPath.setAttribute('d', loopPath(HELLO.dot.x, HELLO.dot.y, pin.x, pin.y));
  const len = introPath.getTotalLength();

  const tl = gsap.timeline({
    onComplete: () => {
      gsap.set(p.lines, { clearProps: 'strokeDasharray,strokeDashoffset' });
      document.documentElement.classList.add('intro-done');
      intro = null;
    },
  });
  intro = tl;

  // 1. The dot runs right, drawing the red line behind it; it loops twice.
  tl.call(() => dot.classList.remove('is-breathing'));
  tl.fromTo(
    introPath,
    { drawSVG: '0%' },
    {
      drawSVG: '100%',
      duration: T.dot,
      ease: 'power1.inOut',
      onUpdate() {
        const pt = introPath.getPointAtLength(len * this.progress());
        dot.setAttribute('cx', pt.x.toFixed(1));
        dot.setAttribute('cy', pt.y.toFixed(1));
      },
    },
  );
  // …and becomes the scarf: the line morphs into the live rope (tail end first), the wrap appears.
  tl.to(dot, { attr: { r: 0 }, duration: 0.2, ease: 'power2.out' }, T.dot - 0.05);
  // Built at that moment so it aims at where the rope is now (if the intro is skipped, the
  // path is simply hidden at the end of the handover).
  tl.call(
    () => {
      const rope = ctx.thread.pathD(true);
      if (!rope) return; // the rope hasn't started yet (e.g. a background tab): just hand over
      gsap.to(introPath, {
        morphSVG: { shape: rope },
        duration: T.handover,
        ease: 'power1.inOut',
      });
    },
    [],
    T.dot,
  );
  if (p.wrap) tl.to(p.wrap, { opacity: 1, duration: 0.15 }, T.dot);
  tl.call(
    () => {
      introPath.style.display = 'none';
      ctx.thread.setVisible(true);
    },
    [],
    T.dot + T.handover,
  );

  // 2. The contour draws in from the scarf outward, each line from its end nearest the neck.
  const items = p.lines.map((el) => {
    const L = el.getTotalLength();
    const a = el.getPointAtLength(0);
    const b = el.getPointAtLength(L);
    const box = el.getBBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const dist = Math.hypot(cx - NECK.x, cy - NECK.y);
    const fromEnd = Math.hypot(b.x - NECK.x, b.y - NECK.y) < Math.hypot(a.x - NECK.x, a.y - NECK.y);
    return { el, dist, fromEnd };
  });
  const maxDist = Math.max(...items.map((i) => i.dist), 1);
  const each = T.draw / 2;
  for (const it of items) {
    tl.fromTo(
      it.el,
      { drawSVG: it.fromEnd ? '100% 100%' : '0% 0%' },
      { drawSVG: '0% 100%', duration: each, ease: 'power1.inOut' },
      T.dot + (it.dist / maxDist) * (T.draw - each),
    );
  }

  // 3. Solids wipe in (top to bottom), shadow settles.
  const solidsAt = T.dot + T.draw;
  tl.to(
    p.fills,
    { clipPath: 'inset(0% 0% 0% 0%)', duration: T.fill, ease: 'power2.out' },
    solidsAt,
  );
  tl.to(p.shadow, { opacity: 1, duration: T.fill, ease: 'power2.out' }, solidsAt);

  // 4. Text, line by line.
  tl.fromTo(
    helloLines(),
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: T.line, ease: 'power3.out', stagger: T.stagger },
    solidsAt + T.fill + T.textDelay,
  );
}

/* ---------- idle loops ---------- */

let blinkTimer = 0;
let headAngle = 0;
const tickHead = () => {
  const p = portraitParts();
  const visible = ctx.walker.frame === PORTRAIT;
  let target = 0;
  if (visible && ctx.pointer) {
    const s = ctx.walker.scale;
    const hx = (62 - 60) * s;
    const hy = (27 - 360) * s;
    const dx = Math.abs(ctx.pointer.x - hx) + 1;
    const dy = ctx.pointer.y - hy;
    const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    target = Math.max(-HELLO.headTurnDeg, Math.min(HELLO.headTurnDeg, deg * 0.25));
  }
  headAngle += (target - headAngle) * 0.08;
  const t = `rotate(${headAngle.toFixed(2)} ${NECK.x} ${NECK.y - 4})`;
  p.head.forEach((g) => g.setAttribute('transform', t));
  // The scarf tail flutters toward a nearby cursor while the portrait is up.
  ctx.thread.setAttractor(visible && pull < HELLO.turnAt ? ctx.pointer : null);
};

function scheduleBlink() {
  const wait = HELLO.blink.min + Math.random() * (HELLO.blink.max - HELLO.blink.min);
  blinkTimer = window.setTimeout(() => {
    const eye = portraitParts().eye;
    if (eye && !ctx.reducedMotion) {
      gsap.fromTo(
        eye,
        { scaleY: 1 },
        {
          scaleY: 0.1,
          transformOrigin: '50% 50%',
          duration: 0.06,
          yoyo: true,
          repeat: 1,
          ease: 'power1.inOut',
        },
      );
    }
    scheduleBlink();
  }, wait * 1000);
}

export const hello: Chapter = {
  id: 'hello',
  restLabel: 'rest-hello',

  mount(world) {
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'scene scene-hello');
    introPath = document.createElementNS(SVGNS, 'path');
    const thread = document.createElementNS(SVGNS, 'g');
    thread.setAttribute('data-anim', 'thread-intro');
    thread.appendChild(introPath);
    dot = document.createElementNS(SVGNS, 'circle');
    dot.setAttribute('class', 'pen-dot is-breathing');
    dot.setAttribute('cx', String(HELLO.dot.x));
    dot.setAttribute('cy', String(HELLO.dot.y));
    dot.setAttribute('r', '5');
    g.append(thread, dot);
    world.appendChild(g);

    // First pose is set without a morph: the intro hides and draws the portrait itself.
    applyPull(0, false);

    const skip = ctx.reducedMotion || window.scrollY > 10;
    if (skip) {
      finishIntro();
      return;
    }
    prepareIntro();
    ctx.onFirstScroll.push(finishIntro);
    const loaded = new Promise<void>((resolve) => {
      if (document.readyState === 'complete') resolve();
      else window.addEventListener('load', () => resolve(), { once: true });
    });
    const wait = new Promise<void>((resolve) => setTimeout(resolve, HELLO.intro.minWait * 1000));
    Promise.all([document.fonts?.ready ?? Promise.resolve(), loaded, wait]).then(() => {
      if (document.documentElement.classList.contains('intro-done')) return;
      playIntro();
    });
  },

  timeline() {
    const range = chapterRange('hello');
    const proxy = { s: 0 };
    const tl = gsap.timeline();
    tl.to(
      proxy,
      {
        s: 1,
        duration: range.hold[1] - range.p0,
        ease: 'none',
        onUpdate: () => applyPull(proxy.s),
      },
      0,
    );
    return tl;
  },

  idle: {
    start() {
      gsap.ticker.add(tickHead);
      scheduleBlink();
    },
    stop() {
      gsap.ticker.remove(tickHead);
      window.clearTimeout(blinkTimer);
      ctx.thread.setAttractor(null);
    },
  },
};
