// Chapter III — Experience: the staircase.
// One flight and one landing per role in site.ts (oldest at the bottom), zig-zagging up into the
// sky. The ground rises into the first steps; each flight draws in ahead of the Walker; on each
// landing the object draws in, the card appears, and the vine grows to that height with its leaves
// unfurling (one leaf per skill, at the landing where it started). At the top the camera eases back
// to show the whole staircase; the vine wraps the last banister, the scarf catches on it for a
// moment, and he walks out along a ledge and jumps: a parachute (chute.ts) carries him to the street.
// Adding a role or a skill in site.ts changes all of this with no code change.

import { gsap } from 'gsap';
import stairsSvg from '../../art/scenes/stairs.svg?raw';
import vineSvg from '../../art/scenes/vine.svg?raw';
import { innerArt } from '../../lib/svg';
import type { SiteContent, SkillGroup } from '../../content/types';
import { STAGE, STAIRS } from '../config';
import type { StairsBeats } from '../config';
import { chapterRange, ctx } from '../context';
import { drawGroup } from '../draw';
import type { Chapter } from './types';

const objectArt = import.meta.glob<string>('../../art/objects/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const SVGNS = 'http://www.w3.org/2000/svg';
const H = STAIRS.railHeight;
const POST = STAIRS.landing - 4; // banister post, measured out from the last step

type Draw = ReturnType<typeof drawGroup>;
interface RailPt {
  x: number;
  y: number;
  s: number;
}
interface Strand {
  path: SVGPathElement;
  /** rail distance → strand length, sampled */
  samples: { s: number; len: number }[];
  maxS: number;
}
interface Leaf {
  g: SVGGElement;
  s: number;
  x: number;
  y: number;
  angle: number;
  tip: { x: number; y: number };
  label: HTMLElement | null;
  open: boolean;
}

let beats: StairsBeats;
let flightsDraw: Draw[] = [];
let landingsDraw: Draw[] = [];
let objectsDraw: Draw[] = [];
let roofDraw: Draw | null = null;
let strands: Strand[] = [];
let sprigs: { path: SVGPathElement; s: number; open: boolean }[] = [];
let leaves: Leaf[] = [];
let rail: RailPt[] = [];
let railAtP: number[] = [];
let grown = 0;
let vineTotal = 0;

let block: HTMLElement | null = null;
let head: HTMLElement | null = null;
let cards: HTMLElement[] = [];
let p = 0;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a || 1e-6));
const smooth = (v: number) => v * v * (3 - 2 * v);

/* ---------- geometry ---------- */

function railAt(s: number) {
  if (s <= 0) return { ...rail[0], tx: 1, ty: 0 };
  for (let i = 1; i < rail.length; i++) {
    const a = rail[i - 1];
    const b = rail[i];
    if (s <= b.s) {
      const t = (s - a.s) / (b.s - a.s || 1);
      const len = b.s - a.s || 1;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        tx: (b.x - a.x) / len,
        ty: (b.y - a.y) / len,
      };
    }
  }
  const z = rail[rail.length - 1];
  return { x: z.x, y: z.y, tx: 0, ty: 1 };
}

/** The handrail as one polyline, bottom to top, then down and around the last banister post. */
function buildRail() {
  const g = beats.geometry;
  const pts: { x: number; y: number }[] = [];
  railAtP = [];
  g.flights.forEach((f, i) => {
    if (i === 0) pts.push({ x: f.S.x, y: f.S.y - H });
    pts.push({ x: f.E.x, y: f.E.y - H });
    if (i < g.flights.length - 1) {
      pts.push({ x: f.P.x, y: f.P.y - H });
    } else {
      // Along the top landing to the last banister, then the coil around it.
      const post = { x: f.E.x + f.dir * POST, y: f.E.y };
      pts.push({ x: post.x, y: post.y - H });
      const turns = 3.2;
      const n = 48;
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        pts.push({
          x: post.x + 6 * Math.sin(2 * Math.PI * turns * t),
          y: post.y - H - 4 + (H - 18) * t,
        });
      }
    }
  });
  rail = [];
  let s = 0;
  pts.forEach((pt, i) => {
    if (i > 0) s += Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y);
    rail.push({ ...pt, s });
  });
  vineTotal = s;
  // Rail distance at each landing's pause point (the vine's height when he arrives there):
  // rail points run S0, E0, P0, E1, P1, … so P_i is point 2 + 2i; the top is the whole vine.
  railAtP = g.flights.map((_, i) => (i < g.flights.length - 1 ? rail[2 + 2 * i].s : vineTotal));
}

/** A vine strand twining along the rail. */
function strandPath(maxS: number, amp: number, phase: number): Strand {
  const samples: { s: number; len: number }[] = [];
  const pts: [number, number][] = [];
  let len = 0;
  for (let s = 0; s <= maxS; s += 5) {
    const r = railAt(s);
    const off = amp * Math.sin((2 * Math.PI * s) / 110 + phase) * Math.min(1, s / 30);
    const x = r.x - r.ty * off;
    const y = r.y + r.tx * off;
    if (pts.length) len += Math.hypot(x - pts[pts.length - 1][0], y - pts[pts.length - 1][1]);
    pts.push([x, y]);
    samples.push({ s, len });
  }
  const path = document.createElementNS(SVGNS, 'path');
  path.setAttribute('d', `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`);
  path.style.strokeDasharray = `${len} ${len}`;
  path.style.strokeDashoffset = `${len}`;
  return { path, samples, maxS };
}

function lenAt(st: Strand, s: number) {
  const k = Math.max(0, Math.min(st.samples.length - 1, Math.round(s / 5)));
  return st.samples[k]?.len ?? 0;
}

/* ---------- beats ---------- */

function growTo(s: number) {
  if (s <= grown) return;
  grown = s;
  for (const st of strands) {
    const total = st.samples[st.samples.length - 1]?.len ?? 0;
    const l = lenAt(st, Math.min(s, st.maxS));
    st.path.style.strokeDashoffset = `${Math.max(0, total - l)}`;
  }
  // A branch grows out once the stem passes it; its leaves unfurl as it does.
  for (const sp of sprigs) {
    if (sp.open || sp.s > s) continue;
    sp.open = true;
    gsap.to(sp.path, {
      strokeDashoffset: 0,
      duration: ctx.reducedMotion ? 0 : 0.5,
      ease: 'power1.inOut',
    });
  }
  for (const leaf of leaves) {
    if (leaf.open || leaf.s > s) continue;
    leaf.open = true;
    const u = { k: 0 };
    gsap.to(u, {
      k: 1,
      delay: ctx.reducedMotion ? 0 : 0.25,
      duration: ctx.reducedMotion ? 0 : 0.6,
      ease: 'power2.out',
      onUpdate: () => {
        const rot = leaf.angle - 20 * (1 - u.k);
        leaf.g.setAttribute(
          'transform',
          `translate(${leaf.x.toFixed(1)} ${leaf.y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${u.k.toFixed(3)})`,
        );
      },
    });
    leaf.label?.classList.add('is-open');
  }
}

/** Everything that follows scroll progress inside the chapter (and the rooftop after it). */
function update(progress: number) {
  p = progress;
  const g = beats.geometry;
  const [a0, a1] = beats.approach;

  // The ground rises into the first steps; each later flight draws while he stands on the landing below.
  flightsDraw.forEach((d, i) => {
    const [s0, s1] = i === 0 ? [a0, a1] : beats.landings[i - 1].hold;
    d.apply(ramp(p, s0, s1));
  });
  // Arriving at a landing: the landing and its object draw in.
  beats.landings.forEach((L, i) => {
    const mid = L.flight[0] + (L.flight[1] - L.flight[0]) * 0.45;
    landingsDraw[i]?.apply(ramp(p, mid, L.flight[1]));
    objectsDraw[i]?.apply(
      ramp(p, L.flight[1] - (L.flight[1] - mid) * 0.4, L.hold[0] + (L.hold[1] - L.hold[0]) * 0.3),
    );
  });

  // The vine grows with him: to each landing's height as he reaches it.
  let target = 0;
  beats.landings.forEach((L, i) => {
    const from = i === 0 ? 0 : railAtP[i - 1];
    const f = ramp(p, L.flight[0], L.flight[1]);
    if (f > 0) target = from + (railAtP[i] - from) * f;
  });
  if (p >= beats.overview[0]) target = vineTotal;
  growTo(target);

  // Top: the camera eases back to show the whole staircase and vine for one beat.
  const [o0, o1] = beats.overview;
  const len = o1 - o0;
  const mix = smooth(ramp(p, o0, o0 + len * 0.35)) * (1 - smooth(ramp(p, o1 - len * 0.3, o1)));
  if (mix > 0) {
    const b = g.bbox;
    const w = (b.x1 - b.x0 + 2 * STAIRS.overviewMargin) / 0.55;
    const h = b.y1 - b.y0 + 2 * STAIRS.overviewMargin;
    const zoom = Math.min(1, STAGE.w / w, STAGE.h / h);
    // The staircase in the middle: the roles sit on either side of it, level with their landings.
    // Nudged left of centre: the title takes the free lower right.
    const x = (b.x0 + b.x1) / 2 + (STAGE.w * 0.06) / zoom;
    ctx.cameraFocus = { x, y: (b.y0 + b.y1) / 2, zoom, mix };
  } else {
    ctx.cameraFocus = null;
  }

  // Stepping off: the scarf catches on the last banister for a moment; the roof draws ahead.
  const [r0, r1] = beats.roof;
  const exitT = ramp(p, beats.exit[0], r0 + (r1 - r0) * 0.6);
  roofDraw?.apply(exitT);
  const last = g.flights[g.flights.length - 1];
  // Caught as he steps past the post; the rope lets go by itself once he's a scarf-length away.
  const caught =
    p > beats.exit[1] - (beats.exit[1] - beats.exit[0]) * 0.12 && p < r0 + (r1 - r0) * 0.25;
  ctx.thread.setTailPin(
    caught && last ? { x: last.E.x + last.dir * POST, y: last.E.y - 92 } : null,
  );
}

/* ---------- HTML: header, cards, skill labels (positioned over the stage every frame) ---------- */

let blockRect: DOMRect | null = null;
const measureBlock = () => {
  blockRect = block?.getBoundingClientRect() ?? null;
};

function placeHtml() {
  if (!block) return;
  if (!blockRect || blockRect.width === 0) measureBlock();
  const br = blockRect;
  if (!br) return;
  const g = beats.geometry;

  // Header: at the start of the chapter and during the overview.
  const [a0, a1] = beats.approach;
  const firstFlight = beats.landings[0]?.flight ?? [a1, a1];
  const headOverview = ramp(p, beats.overview[0] - 0.004, beats.overview[0] + 0.004);
  const headOn =
    (1 - ramp(p, firstFlight[0] + (firstFlight[1] - firstFlight[0]) * 0.3, firstFlight[1])) *
      ramp(p, a0 - 0.01, a0) +
    ramp(p, beats.overview[0], beats.overview[0] + 0.01) *
      (1 - ramp(p, beats.overview[1] - 0.005, beats.overview[1] + 0.005));
  if (head) {
    head.style.opacity = clamp01(headOn).toFixed(3);
    if (headOverview > 0) {
      // In the overview the title moves into the empty lower right, under the right-hand roles.
      const edge = ctx.toClient(g.bbox.x1, 0).x + 20;
      const base = ctx.toClient(0, g.bbox.y1).y;
      const w = head.offsetWidth;
      const h = head.offsetHeight;
      const scale = Math.max(0.4, Math.min(1, (window.innerWidth - edge - 16) / w));
      head.style.transformOrigin = '0 0';
      head.style.transform = `translate(${(edge - br.left).toFixed(1)}px, ${(base - h * scale - 14 - br.top).toFixed(1)}px) scale(${scale.toFixed(3)})`;
    } else {
      head.style.transform = '';
    }
  }

  // Every card is on for the whole overview, so all the roles can be read at once.
  const overviewOn =
    ramp(p, beats.overview[0], beats.overview[0] + 0.012) *
    (1 - ramp(p, beats.overview[1] - 0.004, beats.overview[1] + 0.004));

  // Cards: beside their landing, on while he stands there.
  cards.forEach((card, i) => {
    const L = beats.landings[i];
    const f = g.flights[i];
    if (!L || !f) return;
    // One card at a time while he climbs; all of them together once the camera pulls back.
    const own =
      ramp(p, L.flight[1] - 0.006, L.flight[1]) * (1 - ramp(p, L.hold[1], L.hold[1] + 0.006));
    const o = Math.max(own, overviewOn);
    card.style.opacity = o.toFixed(3);
    card.classList.toggle('is-off', o === 0);
    if (o === 0) {
      // Parked on screen at the block's origin while hidden, so Tab can reach it without the
      // browser scrolling the page to an old off-screen position.
      card.style.transform = '';
      return;
    }
    card.classList.toggle('is-overview', overviewOn > 0);
    if (overviewOn > 0) {
      // Beside its own landing, alternating sides like the zig-zag, all at once.
      const here = ctx.toClient(f.E.x, f.E.y - 60);
      const next = g.flights[i + 2] ?? g.flights[i - 2];
      const gap = next
        ? Math.abs(ctx.toClient(next.E.x, next.E.y).y - ctx.toClient(f.E.x, f.E.y).y)
        : Infinity;
      const margin = 20;
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      // Clear of the whole staircase: outside its right edge, or outside its left edge.
      const edge =
        f.dir > 0 ? ctx.toClient(g.bbox.x1, 0).x + margin : ctx.toClient(g.bbox.x0, 0).x - margin;
      const room = f.dir > 0 ? window.innerWidth - edge - 16 : edge - 16;
      const scale = Math.max(0.3, Math.min(1, room / w, (gap * 0.92) / h));
      const x = f.dir > 0 ? edge : edge - w * scale;
      card.style.transform = `translate(${(x - br.left).toFixed(1)}px, ${(here.y - (h * scale) / 2 - br.top).toFixed(1)}px) scale(${scale.toFixed(3)})`;
      return;
    }
    const at = ctx.toClient(f.E.x + f.dir * STAIRS.cardAt, f.E.y - 150);
    const shift = f.dir > 0 ? '0' : '-100%';
    card.style.transform = `translate(${(at.x - br.left).toFixed(1)}px, ${(at.y - br.top).toFixed(1)}px) translateX(${shift})`;
  });

  // Skill names sit beside their leaves.
  for (const leaf of leaves) {
    if (!leaf.label || !leaf.open) continue;
    const at = ctx.toClient(leaf.tip.x, leaf.tip.y);
    leaf.label.style.transform = `translate(${(at.x - br.left).toFixed(1)}px, ${(at.y - br.top).toFixed(1)}px)`;
  }
}

/* ---------- hovering a leaf: trace it in red and say where the skill was used ---------- */

function hoverLeaf(leaf: Leaf, on: boolean) {
  const trace = leaf.g.querySelector<SVGGElement>('[data-anim="thread-leaf"]');
  if (trace) {
    gsap.killTweensOf(trace.querySelectorAll('path'));
    if (on) {
      trace.style.display = '';
      gsap.fromTo(
        trace.querySelectorAll('path'),
        { drawSVG: '0%' },
        { drawSVG: '100%', duration: 0.35, ease: 'power2.out' },
      );
    } else {
      trace.style.display = 'none';
    }
  }
  leaf.label?.classList.toggle('is-hover', on);
}

export const experience: Chapter = {
  id: 'experience',
  restLabel: 'rest-experience',

  mount(world, content: SiteContent) {
    if (!ctx.stairs) return;
    beats = ctx.stairs;
    const g = beats.geometry;

    const scene = document.createElementNS(SVGNS, 'g');
    scene.setAttribute('class', 'scene scene-stairs');
    world.appendChild(scene);

    // The staircase module, repeated once per role and mirrored on alternate flights.
    const tmp = document.createElementNS(SVGNS, 'g');
    tmp.innerHTML = innerArt(stairsSvg);
    const flightArt = tmp.querySelector('[data-anim="flight"]')?.innerHTML ?? '';
    const landingArt = tmp.querySelector('[data-anim="landing"]')?.innerHTML ?? '';
    const leafArt = (() => {
      const t = document.createElementNS(SVGNS, 'g');
      t.innerHTML = innerArt(vineSvg);
      return t.querySelector('[data-anim="leaf"]')?.innerHTML ?? '';
    })();

    flightsDraw = [];
    landingsDraw = [];
    objectsDraw = [];
    g.flights.forEach((f, i) => {
      const fl = document.createElementNS(SVGNS, 'g');
      fl.setAttribute('transform', `translate(${f.S.x} ${f.S.y}) scale(${f.dir} 1)`);
      fl.innerHTML = flightArt;
      scene.appendChild(fl);
      flightsDraw.push(drawGroup(fl, { each: 0.22 }));

      const la = document.createElementNS(SVGNS, 'g');
      la.setAttribute('transform', `translate(${f.E.x} ${f.E.y}) scale(${f.dir} 1)`);
      la.innerHTML = landingArt;
      scene.appendChild(la);
      landingsDraw.push(drawGroup(la, { each: 0.4 }));

      const role = content.experience[i];
      const raw = objectArt[`../../art/objects/${role.object}.svg`];
      if (raw) {
        const ob = document.createElementNS(SVGNS, 'g');
        ob.setAttribute('transform', `translate(${f.E.x + f.dir * STAIRS.objectAt} ${f.E.y})`);
        ob.innerHTML = innerArt(raw);
        scene.appendChild(ob);
        objectsDraw.push(drawGroup(ob, { each: 0.45 }));
      }
    });

    // The ledge past the last banister, where he jumps (placeholder, drawn by code).
    const roof = document.createElementNS(SVGNS, 'g');
    roof.setAttribute('class', 'roof');
    const O = g.O;
    const E = O.x + STAIRS.ledge;
    const tiles: string[] = [];
    for (let x = O.x + 8; x < E - 6; x += 12) {
      tiles.push(`M${x} ${O.y + 1} L${x - 6} ${O.y + 12}`);
    }
    roof.innerHTML =
      `<g data-part="line"><path d="M${O.x - 6} ${O.y + 0.5} L${E} ${O.y + 0.5}"/>` +
      `<path d="M${O.x - 6} ${O.y} L${O.x - 8} ${O.y + 12} L${E - 6} ${O.y + 12} L${E} ${O.y + 0.5}"/></g>` +
      `<g data-part="hatch"><path d="${tiles.join(' ')}"/></g>`;
    scene.appendChild(roof);
    roofDraw = drawGroup(roof, { each: 0.6 });

    // The vine: one stem to the top (it wraps the last banister) and one branch per skill group.
    buildRail();
    const vine = document.createElementNS(SVGNS, 'g');
    vine.setAttribute('data-part', 'line');
    vine.setAttribute('class', 'vine');
    scene.appendChild(vine);

    const groups = (Object.keys(content.skillGroups) as SkillGroup[]).filter((k) =>
      content.skills.some((s) => s.group === k),
    );
    const maxIndex = g.flights.length - 1;
    // Where a group's branch leaves the stem for skills started at landing k (k = -1: the bottom).
    const branchS = (since: number, gi: number) => {
      const k = Math.min(since, maxIndex);
      if (k < 0) return 40 + gi * 46;
      const corner = rail[Math.min(rail.length - 1, 1 + 2 * k)].s;
      return Math.max(16, corner - 40 - gi * 52);
    };

    const stem = strandPath(vineTotal, 4, 0);
    strands = [stem];
    vine.appendChild(stem.path);

    leaves = [];
    sprigs = [];
    const labels = Array.from(document.querySelectorAll<HTMLElement>('[data-skill]'));
    groups.forEach((group, gi) => {
      // One branch per skill group at each landing where that group gained skills.
      const bySince = new Map<number, { since: number; i: number }[]>();
      content.skills.forEach((sk, i) => {
        if (sk.group !== group) return;
        const list = bySince.get(sk.since) ?? [];
        list.push({ since: sk.since, i });
        bySince.set(sk.since, list);
      });
      for (const [since, list] of bySince) {
        const s0 = branchS(since, gi);
        const r = railAt(s0);
        const off = 4 * Math.sin((2 * Math.PI * s0) / 110) * Math.min(1, s0 / 30);
        const start = { x: r.x - r.ty * off, y: r.y + r.tx * off };
        // Fan the groups out above the rail.
        let nx = -r.ty;
        let ny = r.tx;
        if (ny > 0) {
          nx = -nx;
          ny = -ny;
        }
        const fan = ((gi - (groups.length - 1) / 2) * 24 * Math.PI) / 180;
        const dx = (nx * Math.cos(fan) - ny * Math.sin(fan)) * 0.8 + r.tx * 0.35;
        const dy = (nx * Math.sin(fan) + ny * Math.cos(fan)) * 0.8 + r.ty * 0.35;
        const dl = Math.hypot(dx, dy) || 1;
        const ux = dx / dl;
        const uy = dy / dl;
        const length = 30 + 30 * list.length;
        const end = { x: start.x + ux * length, y: start.y + uy * length };
        const ctrl = { x: (start.x + end.x) / 2 - uy * 8, y: (start.y + end.y) / 2 + ux * 8 };
        const at = (t: number) => ({
          x: (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * ctrl.x + t * t * end.x,
          y: (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * ctrl.y + t * t * end.y,
        });
        const branch = document.createElementNS(SVGNS, 'path');
        branch.setAttribute(
          'd',
          `M${start.x.toFixed(1)} ${start.y.toFixed(1)} Q${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
        );
        vine.appendChild(branch);
        const blen = branch.getTotalLength();
        branch.style.strokeDasharray = `${blen} ${blen}`;
        branch.style.strokeDashoffset = `${blen}`;
        sprigs.push({ path: branch, s: s0, open: false });

        list.forEach((sk, j) => {
          const pt = at((j + 1) / (list.length + 0.4));
          const side = j % 2 === 0 ? 1 : -1;
          const angle = (Math.atan2(uy, ux) * 180) / Math.PI + side * 52;
          const rad = (angle * Math.PI) / 180;
          const leafG = document.createElementNS(SVGNS, 'g');
          leafG.setAttribute('class', 'vine-leaf');
          leafG.setAttribute('data-interactive', '');
          leafG.setAttribute('transform', `translate(${pt.x} ${pt.y}) scale(0)`);
          leafG.innerHTML = `${leafArt}<g data-anim="thread-leaf" style="display:none">${leafArt.replace(/data-part="line"/g, '')}</g>`;
          vine.appendChild(leafG);
          const leaf: Leaf = {
            g: leafG,
            s: s0,
            x: pt.x,
            y: pt.y,
            angle,
            tip: { x: pt.x + Math.cos(rad) * 22, y: pt.y + Math.sin(rad) * 22 },
            label: labels.find((l) => l.dataset.skill === String(sk.i)) ?? null,
            open: false,
          };
          leaf.label?.classList.toggle('to-left', Math.cos(rad) < 0);
          leaves.push(leaf);
          leafG.addEventListener('pointerenter', () => hoverLeaf(leaf, true));
          leafG.addEventListener('pointerleave', () => hoverLeaf(leaf, false));
          leaf.label?.addEventListener('pointerenter', () => hoverLeaf(leaf, true));
          leaf.label?.addEventListener('pointerleave', () => hoverLeaf(leaf, false));
        });
      }
    });

    // HTML parts of the chapter.
    block = document.querySelector<HTMLElement>('[data-chapter-text="experience"]');
    head = block?.querySelector<HTMLElement>('.stairs-head') ?? null;
    cards = Array.from(block?.querySelectorAll<HTMLElement>('[data-landing]') ?? []);
    cards.forEach((card, i) =>
      card.addEventListener('focusin', (e) => {
        // This card's landing, not the chapter's rest point.
        e.stopPropagation();
        const L = beats.landings[i];
        if (L) ctx.goTo((L.hold[0] + L.hold[1]) / 2);
      }),
    );
    window.addEventListener('resize', measureBlock);

    if (ctx.reducedMotion) {
      [...flightsDraw, ...landingsDraw, ...objectsDraw].forEach((d) => d.apply(1));
      roofDraw?.apply(1);
      growTo(vineTotal);
    }
  },

  timeline() {
    const r = chapterRange('experience');
    const tl = gsap.timeline();
    if (!ctx.stairs) return tl;
    const end = ctx.stairs.roof[1];
    const st = { p: r.p0 };
    tl.to(st, { p: end, duration: end - r.p0, ease: 'none', onUpdate: () => update(st.p) }, 0);
    return tl;
  },

  idle: {
    start() {
      measureBlock();
      gsap.ticker.add(placeHtml);
    },
    stop() {
      gsap.ticker.remove(placeHtml);
    },
  },
};
