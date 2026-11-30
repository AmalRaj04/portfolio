// Boots the walk: Lenis smooth scroll, ScrollTrigger, the master timeline, and the per-frame loop.

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

import { site } from '../content/site';
import { SCROLL, STAGE, distanceAt, layout } from './config';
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

gsap.registerPlugin(ScrollTrigger);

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
  });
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

  const walker = createWalker(refs.walker);
  const camera = createCamera(refs.world);
  const ground = groundDrawer(refs.ground);
  const chrome = createChrome(chapters, (p) => goTo(p));
  const thread = createThread(refs.thread);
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
    camera.follow(pt.x, pt.y, dt);
    thread.update(w.pinX, w.pinY, w.vx, w.facing, dt);
    ground.to(pt.x);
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
