// Chapter I — Hello: the Walker.
// Intro (once, on load): a red dot breathes while loading, then becomes a small red paper plane that
// flies in on a looping red trail and scribbles down over where he stands: he appears wherever it
// has passed, as if the thread draws him. It peels away from his shoes into a free flight of long
// smooth loops with a fading trail; then the text appears line by line.
// Scroll-scrubbed: the pull-back from the 62% portrait to the 20% walking profile, with the ground
// drawing out from under his shoes. As he turns to walk, the plane swoops to his neck and becomes the
// scarf (the red thread takes over from the knot); scrolling back sends it off looping again.
// Idle: blink, head turn to the cursor.

import { gsap } from 'gsap';
import { HELLO, WALKER } from '../config';
import { chapterRange, ctx } from '../context';
import type { Chapter } from './types';

const SVGNS = 'http://www.w3.org/2000/svg';
const PORTRAIT = 'portrait';
const NECK = { x: 58.7, y: 59.4 }; // portrait.svg neck anchor, frame units

let introPath: SVGPathElement;
/** The reveal mask's path: the plane's scribble over him, drawn wide in white. */
let revealPath: SVGPathElement;
let dot: SVGCircleElement;
let plane: SVGGElement;
/** The trail in pieces, faintest at the tail. */
const trails: SVGPathElement[] = [];
/** 'flying' while the intro moves it, then 'circling' (or swooping to and from the scarf). */
let planeState: 'waiting' | 'flying' | 'circling' = 'waiting';
/** 0 = looping in the air, 1 = folded into the scarf at his neck. */
const swoop = { m: 0 };
let swoopTo = 0;
const trailPts: [number, number][] = [];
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
  // Turning to walk, the plane swoops into the scarf; turning back, it flies off again.
  if (planeState === 'circling') toScarf(s >= HELLO.turnAt);
}

/** The plane's outline, nose toward +x (a dart seen from the side, one wing toward us). */
const PLANE_D = ['M-11 -2.5 L11 0 L-11 5 L-6 0.8 Z', 'M-6 0.8 L11 0', 'M-6 0.8 L-7.5 7.5 L2.5 2.2'];

function setPlane(x: number, y: number, deg: number, size: number) {
  plane.setAttribute(
    'transform',
    `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${size.toFixed(3)})`,
  );
}

/**
 * The plane's free flight, steered like a real one: constant speed, and it only ever turns
 * smoothly. Its turning drifts slowly (sines at unrelated speeds), so now and then it banks into a
 * long loop; when it strays past its area it curves gently back. Kept in the portrait's units
 * around a centre above his head, and drawn scaled to him (it shrinks as the camera pulls back).
 */
const flight = { x: 0, y: 0, a: 0, t: 0 };

function resetFlight(heading = -0.3) {
  flight.x = -HELLO.orbit.w * 0.8;
  flight.y = HELLO.orbit.h * 0.3;
  flight.a = heading;
  flight.t = 0;
}

const wrapAngle = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));

function steer(dt: number) {
  const O = HELLO.orbit;
  const f = flight;
  f.t += dt;
  const t = f.t;
  let turn =
    O.turn * (Math.sin(0.45 * t) + 0.7 * Math.sin(1.1 * t + 1.7) + 0.35 * Math.sin(2.3 * t + 0.6));
  // Past the edge of its area: curve back toward the middle, harder the further out it is.
  const out = Math.hypot(f.x / O.w, f.y / O.h) - 1;
  if (out > 0) turn += wrapAngle(Math.atan2(-f.y, -f.x) - f.a) * O.home * Math.min(1, out * 2);
  f.a += turn * dt;
  f.x += Math.cos(f.a) * O.speed * dt;
  f.y += Math.sin(f.a) * O.speed * dt;
}

/** The plane's world position from its flight state. */
function flightAt(): [number, number] {
  const k = ctx.walker.scale / HELLO.portraitScale;
  const O = HELLO.orbit;
  return [ctx.pin.x + (O.at.x + flight.x) * k, ctx.pin.y + (O.at.y + flight.y) * k];
}

/** A smooth curve through points: quadratic segments between their midpoints (no corners). */
function smoothD(pts: number[][]): string {
  if (pts.length < 2) return '';
  const f = (p: number[]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${f(pts[0])}`;
  for (let i = 1; i < pts.length - 1; i++) d += ` Q${f(pts[i])} ${f(mid(pts[i], pts[i + 1]))}`;
  return `${d} L${f(pts[pts.length - 1])}`;
}

const tickPlane = (_time: number, deltaMs = 16) => {
  if (planeState !== 'circling') return;
  if (!ctx.reducedMotion) steer(Math.min(50, deltaMs) / 1000);
  const [ox, oy] = flightAt();
  const m = swoop.m;
  // Swooping to the scarf: from wherever it is in its loop to the knot at his neck.
  const x = ox + (ctx.pin.x - ox) * m;
  const y = oy + (ctx.pin.y - oy) * m;
  const heading = (flight.a * 180) / Math.PI;
  const size = HELLO.plane.flight * ctx.walker.scale * (1 - m);
  plane.style.display = m > 0.995 ? 'none' : '';
  setPlane(x, y, heading, size);
  // A red trail behind it while it flies free, fading away toward its tail.
  if (m > 0.02 || ctx.reducedMotion) {
    trailPts.length = 0;
    trails.forEach((el) => el.setAttribute('d', ''));
    return;
  }
  const last = trailPts[trailPts.length - 1];
  const step = 2 * (ctx.walker.scale / HELLO.portraitScale);
  if (!last || Math.hypot(x - last[0], y - last[1]) > step) trailPts.push([x, y]);
  if (trailPts.length > HELLO.orbit.trail) trailPts.shift();
  const pts = [...trailPts, [x, y]];
  const per = Math.ceil(pts.length / trails.length);
  trails.forEach((el, i) => {
    const part = pts.slice(i * per, (i + 1) * per + 1);
    el.setAttribute('d', smoothD(part));
  });
};

/** The plane swoops into the scarf at his neck (or flies back out of it). */
function toScarf(on: boolean) {
  const target = on ? 1 : 0;
  if (swoopTo === target) return;
  swoopTo = target;
  if (!on) ctx.thread.setVisible(false);
  gsap.to(swoop, {
    m: target,
    duration: ctx.reducedMotion ? 0 : 0.45,
    ease: 'power2.inOut',
    overwrite: true,
    onComplete: () => {
      if (on) ctx.thread.setVisible(true);
    },
  });
}

/** After its entrance (or straight away when the intro is skipped), the plane flies free. */
function startCircling() {
  planeState = 'circling';
  plane.style.display = '';
  swoop.m = swoopTo = pull >= HELLO.turnAt ? 1 : 0;
  ctx.thread.setVisible(swoop.m === 1);
  tickPlane(0, 0);
}

/** The entrance: from the dot to where its free flight begins, looping twice (a prolate cycloid). */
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
  p.frame.removeAttribute('mask');
  if (p.wrap) gsap.set(p.wrap, { opacity: 1 });
  gsap.set(helloLines(), { opacity: 1, y: 0 });
  introPath.style.display = 'none';
  dot.style.display = 'none';
  if (planeState === 'waiting') resetFlight();
  startCircling();
  document.documentElement.classList.add('intro-ready', 'intro-done');
}

function prepareIntro() {
  const p = portraitParts();
  gsap.set(p.lines, { drawSVG: '0%' });
  // Hidden until the plane's scribble reveals him (the mask grows along its path).
  p.frame.setAttribute('mask', 'url(#portrait-reveal)');
  gsap.set(revealPath, { strokeDasharray: '0 99999', strokeDashoffset: 0 });
  if (p.wrap) gsap.set(p.wrap, { opacity: 0 });
  gsap.set(helloLines(), { opacity: 0 });
  ctx.thread.setVisible(false);
  document.documentElement.classList.add('intro-ready');
}

/**
 * The plane's scribble over him, in portrait frame units: diagonal passes from above his head down
 * to below his shoes, rounded at the turns, wide enough (REVEAL.width) that the passes overlap.
 */
function scribbleD(): string {
  const R = HELLO.reveal;
  const pts: number[][] = [];
  for (let i = 0; i <= R.passes; i++) {
    const y = R.top + ((R.bottom - R.top) * i) / R.passes;
    pts.push([i % 2 === 0 ? R.left : R.right, y]);
  }
  return smoothD(pts);
}

/** Frame units of the portrait → the plane's own coordinates. */
function frameToWorld(frame: SVGGraphicsElement) {
  // Into the coordinates of the group the plane is drawn in (not the world group: they can differ).
  const host = plane.parentNode as SVGGraphicsElement;
  const m = host
    .getCTM()
    ?.inverse()
    .multiply(frame.getCTM() ?? new DOMMatrix());
  const pt = ctx.svg.createSVGPoint();
  return (x: number, y: number): [number, number] => {
    pt.x = x;
    pt.y = y;
    const q = m ? pt.matrixTransform(m) : pt;
    return [q.x, q.y];
  };
}

function playIntro() {
  const T = HELLO.intro;
  const P = HELLO.plane;
  const p = portraitParts();

  // The scribble's path in his frame, and the same path in the world for the plane to follow.
  revealPath.setAttribute('d', scribbleD());
  const rlen = revealPath.getTotalLength();
  // Where the plane is on the scribble, measured live from the same path the reveal uses, so the
  // two can't drift apart if he settles (moves or rescales) after the intro starts.
  const passAt = (u: number) => {
    const toWorld = frameToWorld(p.frame);
    const d = Math.max(0, Math.min(1, u)) * rlen;
    const qa = revealPath.getPointAtLength(Math.max(0, d - 1));
    const qb = revealPath.getPointAtLength(Math.min(rlen, d + 1));
    const q = revealPath.getPointAtLength(d);
    const [ax, ay] = toWorld(qa.x, qa.y);
    const [bx, by] = toWorld(qb.x, qb.y);
    const [x, y] = toWorld(q.x, q.y);
    return [x, y, Math.atan2(by - ay, bx - ax)];
  };

  // The entrance ends where the scribble starts.
  const [sx, sy] = passAt(0);
  introPath.setAttribute('d', loopPath(HELLO.dot.x, HELLO.dot.y, sx, sy));
  const len = introPath.getTotalLength();

  const tl = gsap.timeline({
    onComplete: () => {
      gsap.set(p.lines, { clearProps: 'strokeDasharray,strokeDashoffset' });
      p.frame.removeAttribute('mask');
      document.documentElement.classList.add('intro-done');
      intro = null;
    },
  });
  intro = tl;

  // 1. The dot folds into a paper plane and flies in on a looping path, drawing the red trail.
  const fly = { p: 0 };
  tl.call(() => {
    dot.classList.remove('is-breathing');
    planeState = 'flying';
    plane.style.display = '';
  });
  tl.to(dot, { attr: { r: 0 }, duration: 0.15, ease: 'power2.in' }, 0);
  tl.fromTo(
    introPath,
    { drawSVG: '0%' },
    { drawSVG: '100%', duration: T.dot, ease: 'power1.inOut' },
    0,
  );
  tl.to(
    fly,
    {
      p: 1,
      duration: T.dot,
      ease: 'power1.in',
      onUpdate() {
        const d = len * fly.p;
        const a = introPath.getPointAtLength(Math.max(0, d - 2));
        const b = introPath.getPointAtLength(Math.min(len, d + 2));
        const heading = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        const size = P.flight * ctx.walker.scale * Math.min(1, fly.p * 6);
        const at = introPath.getPointAtLength(d);
        // Ease onto where the scribble starts now (he may have settled since the path was made).
        const end = introPath.getPointAtLength(len);
        const [lx, ly] = passAt(0);
        const pull = fly.p ** 3;
        setPlane(at.x + (lx - end.x) * pull, at.y + (ly - end.y) * pull, heading, size);
      },
    },
    0,
  );
  // The entrance trail fades away from its far end as the plane starts drawing him.
  tl.to(introPath, { drawSVG: '100% 100%', duration: T.handover, ease: 'power2.inOut' }, T.dot);
  tl.call(() => (introPath.style.display = 'none'), [], T.dot + T.handover);

  // 2. The plane scribbles down over him, head to shoes; he appears wherever it has passed.
  const draw = { u: 0 };
  tl.to(
    draw,
    {
      u: 1,
      duration: T.draw,
      ease: 'power1.inOut',
      onUpdate() {
        // The reveal follows the plane exactly: he shows wherever it has already passed.
        revealPath.style.strokeDasharray = `${(rlen * draw.u).toFixed(1)} ${rlen.toFixed(1)}`;
        revealPath.style.strokeDashoffset = '0';
        const [x, y, a] = passAt(draw.u);
        setPlane(x, y, (a * 180) / Math.PI, P.flight * ctx.walker.scale);
      },
    },
    T.dot,
  );

  // 3. From his shoes it peels away into its free flight, carrying on the way it was heading.
  tl.call(
    () => {
      const [x, y, a] = passAt(1);
      const k = ctx.walker.scale / HELLO.portraitScale;
      flight.x = (x - ctx.pin.x) / k - HELLO.orbit.at.x;
      flight.y = (y - ctx.pin.y) / k - HELLO.orbit.at.y;
      flight.a = a;
      flight.t = 0;
      startCircling();
    },
    [],
    T.dot + T.draw,
  );

  // 4. Text, line by line.
  tl.fromTo(
    helloLines(),
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: T.line, ease: 'power3.out', stagger: T.stagger },
    T.dot + T.draw + T.textDelay,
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
    plane = document.createElementNS(SVGNS, 'g');
    plane.setAttribute('data-anim', 'thread-plane-intro');
    plane.setAttribute('class', 'paper-plane');
    plane.innerHTML = PLANE_D.map((d) => `<path d="${d}"/>`).join('');
    plane.style.display = 'none';
    for (let i = 0; i < HELLO.orbit.fade; i++) {
      const el = document.createElementNS(SVGNS, 'path');
      el.style.opacity = ((i + 1) / HELLO.orbit.fade) ** 1.6 + '';
      thread.appendChild(el);
      trails.push(el);
    }
    g.append(thread, plane, dot);
    // The reveal mask for the portrait (frame units; white shows him).
    const mask = document.createElementNS(SVGNS, 'mask');
    mask.setAttribute('id', 'portrait-reveal');
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    mask.setAttribute('x', '-200');
    mask.setAttribute('y', '-200');
    mask.setAttribute('width', '520');
    mask.setAttribute('height', '800');
    revealPath = document.createElementNS(SVGNS, 'path');
    revealPath.setAttribute('fill', 'none');
    revealPath.setAttribute('stroke', 'white');
    revealPath.setAttribute('stroke-width', String(HELLO.reveal.width));
    revealPath.setAttribute('stroke-linecap', 'round');
    revealPath.setAttribute('stroke-linejoin', 'round');
    revealPath.setAttribute('d', scribbleD());
    mask.appendChild(revealPath);
    (ctx.svg.querySelector('defs') ?? ctx.svg).appendChild(mask);
    world.appendChild(g);
    // The plane flies above him (the scenes layer is under the Walker, whose body would cover it).
    ctx.walker.frameEl(PORTRAIT)?.parentNode?.parentNode?.appendChild(plane);
    gsap.ticker.add(tickPlane);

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
