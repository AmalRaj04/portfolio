// Boots the walk: Lenis smooth scroll, ScrollTrigger, the master timeline, and the per-frame loop.

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

import { site } from '../content/site';
import { SCROLL, STAGE, distanceAt, layout } from './config';
import { ctx } from './context';
import { createBoil } from './boil';
import { createCursor } from './cursor';
import { createThread } from './thread';
import { createCamera } from './camera';
import { createChrome } from './chrome';
import { createWalker } from './walker';
import { findWorld, groundDrawer } from './world';
import type { Chapter } from './chapters/types';
import { hello } from './chapters/hello';
import { about } from './chapters/about';
import { experience } from './chapters/experience';
import { projects } from './chapters/projects';
import { contact } from './chapters/contact';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MorphSVGPlugin);

/** Chapters run their idle loops only within 1.5 viewports of the camera. */
const IDLE_RANGE = 1.5;

const CHAPTERS: Chapter[] = [hello, about, experience, projects, contact];
const powerInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function boot() {
  const walkEl = document.querySelector<HTMLElement>('.walk');
  if (!walkEl) return;

  const refs = findWorld();
  const { knots, chapters } = layout();
  const walkLen = refs.walkPath.getTotalLength();

  // Smooth scroll.
  const lenis = new Lenis({ autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // Shared pieces for the chapters, filled before they mount.
  const walker = createWalker(refs.walker);
  const thread = createThread(refs.thread);
  const ground = groundDrawer(refs.ground);
  const pt0 = refs.svg.createSVGPoint();
  Object.assign(ctx, {
    svg: refs.svg,
    world: refs.world,
    scenes: refs.scenes,
    walker,
    thread,
    ground,
    chapters,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    toClient(x: number, y: number) {
      const m = refs.world.getScreenCTM();
      if (!m) return { x: 0, y: 0 };
      pt0.x = x;
      pt0.y = y;
      const q = pt0.matrixTransform(m);
      return { x: q.x, y: q.y };
    },
  });

  // Pointer in world units, for the head turn and the scarf (fine pointers only).
  let client: { x: number; y: number } | null = null;
  window.addEventListener(
    'pointermove',
    (e) => {
      client = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => (client = null));
  const updatePointer = () => {
    if (!client) {
      ctx.pointer = null;
      return;
    }
    const m = refs.world.getScreenCTM();
    if (!m) return;
    pt0.x = client.x;
    pt0.y = client.y;
    const q = pt0.matrixTransform(m.inverse());
    ctx.pointer = { x: q.x, y: q.y };
  };

  // Master timeline: one proxy tween 0 → 1 plus each chapter's beats at its start.
  const state = { progress: 0 };
  const master = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  master.to(state, { progress: 1, duration: 1 }, 0);
  CHAPTERS.forEach((ch) => {
    const range = chapters.find((c) => c.id === ch.id)!;
    ch.mount(refs.scenes, site);
    master.addLabel(ch.restLabel, range.rest);
    master.add(ch.timeline(), range.p0);
  });

  const st = ScrollTrigger.create({
    trigger: walkEl,
    start: 'top top',
    end: 'bottom bottom',
    scrub: SCROLL.scrub,
    animation: master,
  });

  const scrollFor = (p: number) => st.start + p * (st.end - st.start);
  const goTo = (p: number, duration: number = SCROLL.stopJumpS) =>
    lenis.scrollTo(scrollFor(p), { duration, easing: powerInOut });

  // Snap to a rest point when scrolling stops near one (never during transits).
  // A time window guards the snap instead of onComplete alone: Lenis can ignore a scrollTo
  // (e.g. during native scroll restoration), and then onComplete never fires.
  let lastScrollAt = performance.now();
  let snapUntil = 0;
  let settledOn: number | null = null;
  lenis.on('scroll', () => {
    const now = performance.now();
    lastScrollAt = now;
    if (now > snapUntil) settledOn = null;
    if (!ctx.scrolled) {
      ctx.scrolled = true;
      ctx.onFirstScroll.forEach((fn) => fn());
    }
  });

  // Idle loops: on within 1.5 viewports of the camera, paused otherwise.
  const idleOn = new Map<string, boolean>();
  const toggleIdle = (camCentreX: number) => {
    for (const ch of CHAPTERS) {
      const r = chapters.find((c) => c.id === ch.id)!;
      const near = Math.abs(r.restX - camCentreX) < STAGE.w * IDLE_RANGE;
      if (near === (idleOn.get(ch.id) ?? false)) continue;
      idleOn.set(ch.id, near);
      if (near) ch.idle.start();
      else ch.idle.stop();
    }
  };
  const trySnap = (now: number) => {
    if (now < snapUntil || lenis.isScrolling || now - lastScrollAt < SCROLL.snap.afterMs) return;
    const p = st.progress;
    const ch = chapters.find((c) => p >= c.p0 && p <= c.p1);
    if (!ch || Math.abs(p - ch.rest) > SCROLL.snap.window) return;
    if (settledOn === ch.rest || Math.abs(scrollFor(ch.rest) - lenis.scroll) < 1) return;
    snapUntil = now + SCROLL.snap.durationS * 1000 + 150;
    lenis.scrollTo(scrollFor(ch.rest), {
      duration: SCROLL.snap.durationS,
      easing: powerInOut,
      onComplete: () => {
        settledOn = ch.rest;
      },
    });
  };

  const camera = createCamera(refs.world);
  const chrome = createChrome(chapters, (p) => goTo(p));
  const boil = createBoil(refs.boil, refs.boilFilters);
  const cursor = createCursor();

  // The visible world rect: the 16:9 frame plus whatever paper margin is around it.
  const frameEl = refs.svg.parentElement!;
  const viewport: { ox: number; oy: number; w: number; h: number } = {
    ox: 0,
    oy: 0,
    w: STAGE.w,
    h: STAGE.h,
  };
  const measure = () => {
    const r = frameEl.getBoundingClientRect();
    if (!r.width || !innerWidth) return; // not laid out yet (e.g. a hidden tab)
    const upp = STAGE.w / r.width;
    viewport.ox = r.left * upp;
    viewport.oy = r.top * upp;
    viewport.w = innerWidth * upp;
    viewport.h = innerHeight * upp;
  };
  measure();
  window.addEventListener('resize', measure);

  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(100, now - last);
    last = now;

    const p = state.progress;
    const d = Math.max(0, Math.min(walkLen, distanceAt(knots, p)));
    const pt = refs.walkPath.getPointAtLength(d);

    const w = walker.update(d, pt.x, pt.y, now);
    ctx.pin = { x: w.pinX, y: w.pinY };
    camera.follow(pt.x, pt.y, dt);
    updatePointer();
    thread.update(w.pinX, w.pinY, w.vx, w.facing, dt);
    ground.to(pt.x, ctx.groundReveal);
    toggleIdle(camera.x + STAGE.w / 2);
    boil.update(
      { x: camera.x - viewport.ox, y: camera.y - viewport.oy, w: viewport.w, h: viewport.h },
      now,
      dt,
    );
    cursor.update(now);
    chrome.update(p);
    trySnap(now);
  });

  if (import.meta.env.DEV) Object.assign(window, { __walk: { lenis, st, state, chapters, goTo } });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  document.documentElement.classList.add('walk-ready');
}

boot();
