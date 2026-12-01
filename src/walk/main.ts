// Boots the walk: Lenis smooth scroll, a scrubbed master timeline, and the per-frame loop.
// Chapters I and II load with the page; III to V load when the camera gets within 2 viewports.

import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

import { site } from '../content/site';
import { CAMERA, SCROLL, STAGE, STAIRS, distanceAt, layout } from './config';
import type { ChapterId } from './config';
import { ctx } from './context';
import { createBoil } from './boil';
import { createCursor } from './cursor';
import { createThread } from './thread';
import { createCamera } from './camera';
import { createChrome } from './chrome';
import { createWalker } from './walker';
import type { StepInfo } from './walker';
import { findWorld, groundDrawer } from './world';
import type { Chapter } from './chapters/types';
import { hello } from './chapters/hello';
import { mountTransits, resetTransits, updateTransits } from './chapters/transits';
import { createChute } from './chute';
import { about } from './chapters/about';

gsap.registerPlugin(DrawSVGPlugin, MorphSVGPlugin);

/** Chapters run their idle loops only within 1.5 viewports of the camera… */
const IDLE_RANGE = 1.5;
/** …and III to V are loaded once the camera is within 2 viewports of them. */
const LOAD_RANGE = 2;

const LAZY: Partial<Record<ChapterId, () => Promise<Chapter>>> = {
  experience: () => import('./chapters/experience').then((m) => m.experience),
  projects: () => import('./chapters/projects').then((m) => m.projects),
  contact: () => import('./chapters/contact').then((m) => m.contact),
};

const powerInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function boot() {
  const walkEl = document.querySelector<HTMLElement>('.walk');
  if (!walkEl) return;

  const refs = findWorld();
  const { knots, chapters, stairs, transits } = layout(site.experience.length);
  const walkLen = refs.walkPath.getTotalLength();
  const frameEl = refs.svg.parentElement!;

  // Smooth scroll.
  // Wheel gestures pass through the soft stops below before Lenis applies them.
  type Wheel = { deltaX: number; deltaY: number; event: WheelEvent | TouchEvent };
  let gate: (d: Wheel) => boolean = () => true;
  const lenis = new Lenis({ autoRaf: false, virtualScroll: (d) => gate(d as Wheel) });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // Master timeline: one proxy tween 0 → 1 plus each chapter's beats at its start.
  const state = { progress: 0 };
  const master = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  master.to(state, { progress: 1, duration: 1 }, 0);
  chapters.forEach((c) => master.addLabel(`rest-${c.id}`, c.rest));

  // Scroll → progress, scrubbed: the timeline eases toward the scroll position and catches up in
  // about a second (what ScrollTrigger's scrub: 1 did, without shipping ScrollTrigger).
  const st = { start: 0, end: 1, progress: 0, smooth: 0 };
  const measureScroll = () => {
    st.start = walkEl.offsetTop;
    st.end = Math.max(st.start + 1, walkEl.offsetTop + walkEl.offsetHeight - innerHeight);
    st.progress = Math.max(0, Math.min(1, (lenis.scroll - st.start) / (st.end - st.start)));
  };
  measureScroll();
  st.smooth = st.progress;
  window.addEventListener('resize', measureScroll);
  lenis.on('scroll', measureScroll);
  const scrollFor = (p: number) => st.start + p * (st.end - st.start);

  // Soft stops at each chapter's rest point (see SCROLL.gates).
  // Every chapter's rest, plus each landing on the stairs (each has its own card).
  const stops = [
    ...chapters.filter((c) => c.rest > 0).map((c) => c.rest),
    ...(stairs?.landings.map((l) => (l.hold[0] + l.hold[1]) / 2) ?? []),
  ].sort((a, b) => a - b);
  let holding = false;
  let heldDir = 0;
  let heldSince = 0;
  let lastAt = 0;
  let lastMag = 0;
  let steady = 0;
  gate = (d) => {
    if (!SCROLL.gates.enabled || !d.event.type.includes('wheel') || d.deltaY === 0) return true;
    const now = performance.now();
    const dir = Math.sign(d.deltaY);
    const mag = Math.abs(d.deltaY);
    const G = SCROLL.gates;
    // A new scroll, not the tail of the last one: a pause, a turn, or deltas growing again.
    const fresh = now - lastAt > G.gapMs || dir !== heldDir || mag > lastMag * G.newSwipe + 2;
    // Momentum always shrinks; steady deltas mean someone is turning the wheel on purpose.
    steady = mag > 4 && mag >= lastMag * 0.98 ? steady + 1 : 0;
    lastAt = now;
    lastMag = mag;
    if (holding && (fresh || steady >= G.steadyEvents || now - heldSince > G.maxHoldMs)) {
      holding = false;
    }
    if (holding) {
      // The leftover momentum is held at the stop (cancelled so the page stays put).
      if (d.event.cancelable) d.event.preventDefault();
      return false;
    }
    const from = lenis.targetScroll;
    const to = from + d.deltaY;
    for (const r of stops) {
      const y = scrollFor(r);
      if ((from < y - 1 && to >= y) || (from > y + 1 && to <= y)) {
        d.deltaY = y - from;
        holding = true;
        heldDir = dir;
        heldSince = now;
        break;
      }
    }
    return true;
  };
  const goTo = (p: number, duration: number = SCROLL.stopJumpS) =>
    lenis.scrollTo(scrollFor(p), { duration, easing: powerInOut });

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
    stairs,
    goTo: (p: number) => goTo(p),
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

  // Chapters: I and II now, the rest on approach.
  const loaded = new Map<ChapterId, Chapter>();
  const loading = new Set<ChapterId>();
  const add = (ch: Chapter) => {
    const range = chapters.find((c) => c.id === ch.id)!;
    ch.mount(refs.scenes, site);
    const tl = ch.timeline();
    master.add(tl, range.p0);
    // Bring the late-added beats up to where the walk already is.
    tl.time(Math.max(0, Math.min(tl.duration(), master.time() - range.p0)));
    loaded.set(ch.id, ch);
  };
  add(hello);
  add(about);
  mountTransits(refs.scenes, refs.svg.querySelector('defs')!, transits);
  const chute = createChute(refs.scenes);
  const loadNear = (camX: number, p: number) => {
    for (const c of chapters) {
      const load = LAZY[c.id];
      if (!load || loaded.has(c.id) || loading.has(c.id)) continue;
      if (Math.abs(c.x0 - camX) > STAGE.w * LOAD_RANGE && p < c.p0 - 0.02) continue;
      loading.add(c.id);
      load().then(add);
    }
  };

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

  // Snap to a rest point when scrolling stops near one (never during transits).
  // A time window guards the snap instead of onComplete alone: Lenis can ignore a scrollTo
  // (e.g. during native scroll restoration), and then onComplete never fires.
  let lastScrollAt = performance.now();
  let snapUntil = 0;
  let settledOn: number | null = null;
  let lastDir = 0;
  lenis.on('scroll', () => {
    const now = performance.now();
    lastScrollAt = now;
    if (lenis.direction) lastDir = lenis.direction;
    if (now > snapUntil) settledOn = null;
    if (!ctx.scrolled) {
      ctx.scrolled = true;
      ctx.onFirstScroll.forEach((fn) => fn());
    }
  });
  const trySnap = (now: number) => {
    if (now < snapUntil || lenis.isScrolling || now - lastScrollAt < SCROLL.snap.afterMs) return;
    const p = st.progress;
    const ch = chapters.find((c) => p >= c.p0 && p <= c.p1);
    if (!ch || Math.abs(p - ch.rest) > SCROLL.snap.window) return;
    // Only pull toward a rest he is walking up to, never back to one being left.
    const leaving = (p > ch.rest && lastDir > 0) || (p < ch.rest && lastDir < 0);
    if (leaving) return;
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

  // Idle loops: on within 1.5 viewports of the camera, paused otherwise.
  const idleOn = new Map<string, boolean>();
  const toggleIdle = (camX: number) => {
    for (const [id, ch] of loaded) {
      const r = chapters.find((c) => c.id === id)!;
      const near = Math.abs(r.restX - camX) < STAGE.w * IDLE_RANGE;
      if (near === (idleOn.get(id) ?? false)) continue;
      idleOn.set(id, near);
      if (near) ch.idle.start();
      else ch.idle.stop();
    }
  };

  // On the stairs: climb frames along each flight, facing held to the flight's direction.
  const stepAt = (d: number): StepInfo & { onStairs: boolean } => {
    if (!stairs) return { onStairs: false };
    const fl = stairs.flightD;
    for (let i = 0; i < fl.length; i++) {
      const f = fl[i];
      if (d >= f.start && d <= f.end) {
        // Standing at the pause point (the next flight's foot): still facing his landing.
        if (i > 0 && d - f.start < 2) return { lockDir: fl[i - 1].dir, onStairs: true };
        return { climbS: d - f.start, lockDir: f.dir, onStairs: true };
      }
      const nextStart = i + 1 < fl.length ? fl[i + 1].start : Infinity;
      const isLast = i === fl.length - 1;
      if (d > f.end && (d < nextStart || isLast)) {
        // On landing i (the top landing runs out to the banister).
        const topEnd = f.end + STAIRS.landing + 10;
        if (!isLast || d < topEnd) return { lockDir: f.dir, onStairs: !isLast || d < topEnd };
      }
    }
    return { onStairs: false };
  };

  const camera = createCamera(refs.world, frameEl);
  const chrome = createChrome(chapters, (p) => goTo(p));
  const boil = createBoil(refs.boil, refs.boilFilters);
  const cursor = createCursor();

  // Paper margin around the 16:9 frame, in world units at zoom 1.
  const margin: { ox: number; oy: number; w: number; h: number } = {
    ox: 0,
    oy: 0,
    w: STAGE.w,
    h: STAGE.h,
  };
  const measure = () => {
    const r = frameEl.getBoundingClientRect();
    if (!r.width || !innerWidth) return; // not laid out yet (e.g. a hidden tab)
    const upp = STAGE.w / r.width;
    margin.ox = r.left * upp;
    margin.oy = r.top * upp;
    margin.w = innerWidth * upp;
    margin.h = innerHeight * upp;
  };
  measure();
  window.addEventListener('resize', measure);

  let last = performance.now();
  gsap.ticker.add(() => {
    const now = performance.now();
    const dt = Math.min(100, now - last);
    last = now;

    // Scrub toward the scroll position (time constant ≈ 0.3 s, settled in about 1 s).
    st.smooth += (st.progress - st.smooth) * (1 - Math.exp(-dt / (SCROLL.scrub * 300)));
    if (Math.abs(st.progress - st.smooth) < 1e-5) st.smooth = st.progress;
    if (master.progress() !== st.smooth) master.progress(st.smooth);

    const p = state.progress;
    const d = Math.max(0, Math.min(walkLen, distanceAt(knots, p)));
    const pt = refs.walkPath.getPointAtLength(d);
    const step = stepAt(d);

    chute.update(d, pt.x, pt.y, now);
    const w = walker.update(d, pt.x, pt.y, now, step);
    ctx.pin = { x: w.pinX, y: w.pinY };
    camera.follow(
      {
        x: pt.x,
        y: pt.y,
        // On the stairs: 60% from the top, and room on the side of the card he faces.
        anchorX: step.onStairs
          ? w.facing > 0
            ? 0.4
            : 0.6
          : CAMERA.anchorX +
            ((ctx.cameraAnchor?.x ?? CAMERA.anchorX) - CAMERA.anchorX) *
              (ctx.cameraAnchor?.mix ?? 0),
        anchorY: step.onStairs ? CAMERA.anchorYStairs : CAMERA.anchorY,
        focus: ctx.cameraFocus,
      },
      dt,
    );
    updatePointer();
    thread.update(w.pinX, w.pinY, w.vx, w.facing, dt);
    if (!rewinding) ground.to(pt.x, ctx.groundReveal);
    updateTransits(pt.x, now);

    const v = camera.view();
    const z = camera.zoom;
    loadNear(v.x + v.w / 2, p);
    toggleIdle(v.x + v.w / 2);
    boil.update(
      { x: v.x - margin.ox / z, y: v.y - margin.oy / z, w: margin.w / z, h: margin.h / z },
      now,
      dt,
    );
    cursor.update(now);
    chrome.update(p);
    trySnap(now);
  });

  // "walk again": the line undraws back to Chapter I in 1.6 s while the page scrolls to the top;
  // every scene is then undrawn so the walk draws itself again.
  let rewinding = false;
  ctx.rewind = () => {
    if (rewinding) return;
    rewinding = true;
    const from = { len: ground.drawn };
    const dur = ctx.reducedMotion ? 0 : SCROLL.stopJumpS;
    gsap.to(from, {
      len: 0,
      duration: dur,
      ease: 'power2.inOut',
      onUpdate: () => ground.setDrawn(from.len),
    });
    lenis.scrollTo(0, {
      duration: dur,
      easing: powerInOut,
      immediate: ctx.reducedMotion,
      force: true,
      onComplete: () => {
        loaded.forEach((ch) => ch.reset?.());
        resetTransits();
        chute.reset();
        ground.reset();
        rewinding = false;
      },
    });
  };

  // Opened as /#stall (the project pages' "back to the stall" when there is no history): start there.
  if (location.hash === '#stall') {
    const r = chapters.find((c) => c.id === 'projects');
    if (r) {
      requestAnimationFrame(() =>
        lenis.scrollTo(scrollFor(r.rest), { immediate: true, force: true }),
      );
      ctx.onFirstScroll.forEach((fn) => fn());
    }
  }

  if (import.meta.env.DEV) {
    Object.assign(window, { __walk: { lenis, st, state, chapters, stairs, goTo, loaded, ctx } });
  }

  document.fonts?.ready.then(measureScroll);
  document.documentElement.classList.add('walk-ready');
}

boot();
