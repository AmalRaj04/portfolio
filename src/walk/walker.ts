// The Walker: picks a frame by distance travelled (flip-book, no tweening), idles when still,
// and turns around after sustained reverse movement. Chapters can hold a scene pose (sitting,
// portrait, apron…), which is cross-swapped with a 150 ms line morph.

import { gsap } from 'gsap';
import { STAIRS, THREAD, WALKER } from './config';
import { knotAt } from '../lib/walker';

export interface PoseOptions {
  /** Force a facing while the pose is held (scene poses are drawn facing right). */
  face?: 1 | -1;
  /** Morph from the current frame (default) or swap instantly. */
  morph?: boolean;
}

const MORPH_S = 0.15;
const CLIMB_FRAMES = 6;
/** One climb cycle covers two treads along the stair line. */
const CLIMB_CYCLE = 2 * Math.hypot(STAIRS.run, STAIRS.rise);

export interface StepInfo {
  /** Facing is held to this while set (on the stairs: the flight's direction). */
  lockDir?: 1 | -1 | null;
  /** Distance climbed along the current flight; null when not on a flight. */
  climbS?: number | null;
}

export function createWalker(el: SVGGElement) {
  const frames = new Map<string, SVGGElement>();
  // A drawing shared by several frames is inlined once; data-also lists the other names it stands for.
  el.querySelectorAll<SVGGElement>('[data-frame]').forEach((g) => {
    frames.set(g.dataset.frame!, g);
    g.dataset.also?.split(' ').forEach((n) => frames.set(n, g));
  });
  const walkNames = Array.from({ length: WALKER.frames }, (_, i) => `walk-0${i + 1}`);
  const climbNames = Array.from({ length: CLIMB_FRAMES }, (_, i) => `climb-0${i + 1}`);

  // Neck anchor per frame (frame units, origin at the feet centre), where the scarf tail is pinned.
  const necks = new Map<string, { x: number; y: number }>();
  frames.forEach((g, name) => {
    const c = g.querySelector('[data-anchor="neck"]');
    // The rope leaves the scarf's knot, on the back edge of the neck when the drawing gives it.
    const knot = c?.getAttribute('data-knot')?.split(' ').map(Number);
    const back = c?.getAttribute('data-span')?.split(' ')[0];
    const off = knot
      ? { x: knot[0], y: knot[1] }
      : back != null
        ? knotAt(Number(back))
        : THREAD.offset;
    necks.set(name, {
      x: Number(c?.getAttribute('cx') ?? 66) - 60 + off.x,
      y: Number(c?.getAttribute('cy') ?? 53) - 360 + off.y,
    });
  });

  // The page renders the idle frame visible; everything else starts hidden.
  let current = 'idle';
  let facing: 1 | -1 = 1;
  let scale: number = WALKER.scale;
  let pose: string | null = null;
  let poseOpts: PoseOptions = {};
  let pendingMorph = false;
  let lastD: number | null = null;
  let lastX: number | null = null;
  let lastMoveAt = -Infinity;
  let tilt = 0;
  let tiltPivot = { x: 0, y: 0 };
  let reverseSince: number | null = null;

  /** Line morph between two frames: paths pair up by order; unpaired ones fade in. */
  function morph(from: SVGGElement, to: SVGGElement) {
    const src = Array.from(from.querySelectorAll<SVGPathElement>('[data-part="line"] path'));
    const dst = Array.from(to.querySelectorAll<SVGPathElement>('[data-part="line"] path'));
    dst.forEach((p, i) => {
      const s = src[i];
      if (s) {
        gsap.from(p, {
          morphSVG: { shape: s.getAttribute('d') ?? '' },
          duration: MORPH_S,
          ease: 'power1.inOut',
          overwrite: true,
        });
      } else {
        gsap.fromTo(p, { opacity: 0 }, { opacity: 1, duration: MORPH_S, overwrite: true });
      }
    });
    const solids = to.querySelectorAll(
      '[data-part="fill"], [data-part="shadow"], [data-anim="scarf"]',
    );
    gsap.fromTo(solids, { opacity: 0 }, { opacity: 1, duration: MORPH_S, overwrite: true });
  }

  function show(name: string, withMorph = false) {
    if (name === current) return;
    const from = frames.get(current);
    const to = frames.get(name);
    from?.setAttribute('display', 'none');
    to?.removeAttribute('display');
    if (withMorph && from && to && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      morph(from, to);
    }
    current = name;
  }

  return {
    get facing() {
      return facing;
    },
    get scale() {
      return scale;
    },
    get frame() {
      return current;
    },
    /** The <g data-frame> element for a frame or pose. */
    frameEl(name: string) {
      return frames.get(name) ?? null;
    },
    /** World units per frame unit. Line weight stays constant on screen (CSS reads the var). */
    setScale(s: number) {
      if (s === scale) return;
      scale = s;
      el.style.setProperty('--walker-scale', s.toFixed(4));
    },
    /** Rotate the whole figure by `deg` about `pivot` (world units from his feet); 0 = upright. */
    setTilt(deg: number, pivot: { x: number; y: number } = { x: 0, y: 0 }) {
      tilt = deg;
      tiltPivot = pivot;
    },
    /** Hold a scene pose (null returns to the walk/idle cycle). Morphs on the next update. */
    setPose(name: string | null, opts: PoseOptions = {}) {
      if (name === pose) return;
      pose = name;
      poseOpts = opts;
      pendingMorph = opts.morph !== false;
    },
    /**
     * d = distance along the walk path, (x, y) = point on it, now = ms timestamp.
     * Returns where the scarf tail is pinned (world units) and the horizontal velocity.
     */
    update(d: number, x: number, y: number, now: number, step: StepInfo = {}) {
      const v = lastD === null ? 0 : d - lastD;
      const vx = lastX === null ? 0 : x - lastX;
      lastD = d;
      lastX = x;

      if (Math.abs(v) > WALKER.minSpeed) lastMoveAt = now;
      if (step.lockDir) {
        facing = step.lockDir;
        reverseSince = null;
      } else if (Math.abs(vx) > WALKER.minSpeed) {
        // Facing follows horizontal movement (on the stairs path distance and x disagree).
        const dir = vx > 0 ? 1 : -1;
        if (dir !== facing) {
          reverseSince ??= now;
          if (now - reverseSince > WALKER.turnAfterMs) {
            facing = dir;
            reverseSince = null;
          }
        } else {
          reverseSince = null;
        }
      }

      let next: string;
      if (pose) {
        next = pose;
        if (poseOpts.face) facing = poseOpts.face;
      } else if (step.climbS != null) {
        // On a flight: one climb cycle per two treads; when he stops he holds the step he's on.
        const i = Math.floor((step.climbS / CLIMB_CYCLE) * CLIMB_FRAMES);
        next = climbNames[((i % CLIMB_FRAMES) + CLIMB_FRAMES) % CLIMB_FRAMES];
      } else if (now - lastMoveAt > WALKER.idleAfterMs) {
        next = 'idle';
      } else {
        // Facing left, distance decreases as he walks forward, so count it the other way.
        const steps = Math.floor(((facing * d) / WALKER.stride) * WALKER.frames);
        next = walkNames[((steps % WALKER.frames) + WALKER.frames) % WALKER.frames];
      }
      // Scene poses morph in and out; the walk cycle swaps discretely (flip-book).
      const poseChange = pendingMorph && next !== current;
      show(next, poseChange);
      if (poseChange) pendingMorph = false;

      const turn = tilt
        ? ` rotate(${tilt.toFixed(2)} ${tiltPivot.x.toFixed(1)} ${tiltPivot.y.toFixed(1)})`
        : '';
      el.setAttribute(
        'transform',
        `translate(${x.toFixed(2)} ${y.toFixed(2)})${turn} scale(${(facing * scale).toFixed(4)} ${scale.toFixed(4)})`,
      );

      const neck = necks.get(current) ?? { x: 6, y: -307 };
      let nx = facing * scale * neck.x;
      let ny = scale * neck.y;
      if (tilt) {
        // The scarf hangs from where the neck is after the turn.
        const r = (tilt * Math.PI) / 180;
        const dx = nx - tiltPivot.x;
        const dy = ny - tiltPivot.y;
        nx = tiltPivot.x + dx * Math.cos(r) - dy * Math.sin(r);
        ny = tiltPivot.y + dx * Math.sin(r) + dy * Math.cos(r);
      }
      return {
        pinX: x + nx,
        pinY: y + ny,
        vx,
        facing,
      };
    },
  };
}
