// The red thread: the scarf tail as a short Verlet rope pinned at the Walker's neck.
// Gravity pulls it down, a wind opposite to the Walker's movement blows it back, and a light
// breeze keeps it alive when he stands still. Drawn as one red path; the last 30% fades out.
// At chapter moments the thread can leave the sim and follow a scripted path (setScripted).

import { THREAD } from './config';

interface Pt {
  x: number;
  y: number;
  px: number;
  py: number;
}

const SVGNS = 'http://www.w3.org/2000/svg';

export function createThread(group: SVGGElement) {
  const n = THREAD.points;
  const pts: Pt[] = [];
  let primed = false;

  // One path for the solid 70%, then short segments that fade out.
  const fadeFrom = Math.floor(n * (1 - THREAD.fade));
  const body = document.createElementNS(SVGNS, 'path');
  group.appendChild(body);
  const tail: SVGPathElement[] = [];
  for (let i = fadeFrom; i < n - 1; i++) {
    const seg = document.createElementNS(SVGNS, 'path');
    const t = (i - fadeFrom + 1) / (n - fadeFrom);
    seg.style.opacity = (1 - t * 0.92).toFixed(3);
    group.appendChild(seg);
    tail.push(seg);
  }

  let scripted: string | null = null;
  let time = 0;
  /** Size multiplier: the rope (and its forces) grow with the Walker (the Chapter I portrait). */
  let size = 1;
  let attractor: { x: number; y: number } | null = null;
  /** When set, the tail end is caught on this point (the last banister). */
  let tailPin: { x: number; y: number } | null = null;
  /** Once the tail slips off, it stays free until the catch is re-armed (setTailPin(null)). */
  let slipped = false;

  function prime(x: number, y: number, facing: number) {
    pts.length = 0;
    for (let i = 0; i < n; i++) {
      const px = x - facing * i * THREAD.segment * size * 0.7;
      const py = y + i * THREAD.segment * size * 0.7;
      pts.push({ x: px, y: py, px, py });
    }
    primed = true;
  }

  function step(ax: number, ay: number, vx: number, facing: number, dt: number) {
    time += dt;
    // Wind: against the movement, plus a slow breeze that lifts the tail backwards.
    const breeze =
      THREAD.breeze * (0.65 + 0.35 * Math.sin(time * 1.3) + 0.15 * Math.sin(time * 3.7));
    const v = Math.max(-THREAD.maxSpeed, Math.min(THREAD.maxSpeed, vx));
    const windX = (-v * THREAD.drag - facing * breeze) * size;
    const lift = (Math.min(THREAD.maxLift, Math.abs(v) * THREAD.lift) + breeze * 0.25) * size;

    pts[0].x = ax;
    pts[0].y = ay;
    pts[0].px = ax;
    pts[0].py = ay;

    // Flutter: a wave travelling down the tail, stronger with speed, faint when still.
    const speed = Math.min(1, Math.abs(v) / THREAD.flutterSpeed);
    const flutter = THREAD.flutter * (0.25 + 0.75 * speed) * size;
    const reach = THREAD.attract.radius * size;
    for (let i = 1; i < n; i++) {
      const p = pts[i];
      const k = i / (n - 1); // outer points catch more wind
      const wave = Math.sin(
        time * THREAD.flutterHz * Math.PI * 2 - k * THREAD.flutterWaves * Math.PI * 2,
      );
      let nx = p.x + (p.x - p.px) * THREAD.damping + windX * (0.4 + k);
      let ny =
        p.y +
        (p.y - p.py) * THREAD.damping +
        THREAD.gravity * size -
        lift * (0.3 + k) +
        wave * flutter * k;
      // Cursor nearby: the tail flutters toward it.
      if (attractor) {
        const ax2 = attractor.x - p.x;
        const ay2 = attractor.y - p.y;
        const dist = Math.hypot(ax2, ay2);
        if (dist < reach && dist > 1e-3) {
          const f = THREAD.attract.force * size * (1 - dist / reach) * k;
          const jitter = Math.sin(time * 19 + i * 1.7) * 0.6;
          nx += (ax2 / dist) * f + (-ay2 / dist) * f * jitter;
          ny += (ay2 / dist) * f + (ax2 / dist) * f * jitter;
        }
      }
      p.px = p.x;
      p.py = p.y;
      p.x = nx;
      p.y = ny;
    }

    // Follow-the-leader: walk out from the pin and put each point exactly one segment from the
    // previous one. Inextensible even when the pin jumps far in a frame (fast scrolling).
    for (let i = 1; i < n; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-6;
      const nx = a.x + (dx / d) * THREAD.segment * size;
      const ny = a.y + (dy / d) * THREAD.segment * size;
      // Carry a share of the correction into the previous position so the move doesn't turn
      // into velocity (keeps the rope from whipping after a jump).
      b.px += (nx - b.x) * THREAD.carry;
      b.py += (ny - b.y) * THREAD.carry;
      b.x = nx;
      b.y = ny;
    }

    // Caught: hold the tail end on the pin, then relax back toward the neck once.
    // Slips free once he walks further from the post than the (stretched) scarf reaches.
    const catchReach = (n - 1) * THREAD.segment * size * THREAD.catchStretch;
    if (tailPin && Math.hypot(tailPin.x - ax, tailPin.y - ay) > catchReach) {
      tailPin = null;
      slipped = true;
    }
    if (tailPin) {
      const end = pts[n - 1];
      end.x = tailPin.x;
      end.y = tailPin.y;
      end.px = end.x;
      end.py = end.y;
      for (let i = n - 2; i > 0; i--) {
        const a = pts[i + 1];
        const b = pts[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        if (d > THREAD.segment * size) {
          b.x = a.x + (dx / d) * THREAD.segment * size;
          b.y = a.y + (dy / d) * THREAD.segment * size;
        }
      }
    }
  }

  // Smooth curve through points: quadratic segments between midpoints.
  function curve(from: number, to: number): string {
    const f = (v: number) => v.toFixed(1);
    let d = `M${f(pts[from].x)} ${f(pts[from].y)}`;
    for (let i = from + 1; i < to; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      d += ` Q${f(pts[i].x)} ${f(pts[i].y)} ${f(mx)} ${f(my)}`;
    }
    return `${d} L${f(pts[to].x)} ${f(pts[to].y)}`;
  }

  function draw() {
    if (scripted !== null) return;
    body.setAttribute('d', curve(0, fadeFrom));
    tail.forEach((seg, j) => {
      const i = fadeFrom + j;
      seg.setAttribute(
        'd',
        `M${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} L${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`,
      );
    });
  }

  let acc = 0;
  const STEP = 1000 / 60;

  return {
    /**
     * Advance the rope. (ax, ay) = neck pin in world units, vx = Walker velocity (units/frame),
     * facing = 1 right / -1 left, dtMs = frame time.
     */
    update(ax: number, ay: number, vx: number, facing: number, dtMs: number) {
      if (!primed) prime(ax, ay, facing);
      // Fixed 60 Hz steps keep the rope stable at any frame rate.
      acc = Math.min(acc + dtMs, STEP * 4);
      while (acc >= STEP) {
        step(ax, ay, vx, facing, STEP / 1000);
        acc -= STEP;
      }
      draw();
    },
    /** Leave the rope sim and show a scripted path (bookmark, banister, plane); null returns to the sim. */
    setScripted(d: string | null) {
      scripted = d;
      if (d !== null) {
        body.setAttribute('d', d);
        tail.forEach((s) => s.setAttribute('d', ''));
      }
    },
    /** Current rope points (for scripted handovers). */
    points: () => pts.map((p) => ({ x: p.x, y: p.y })),
    /** Rope as one smooth path string, optionally reversed (tail end first). */
    pathD(reversed = false) {
      if (pts.length < 2) return '';
      const list = reversed ? [...pts].reverse() : pts;
      const f = (v: number) => v.toFixed(1);
      let d = `M${f(list[0].x)} ${f(list[0].y)}`;
      for (let i = 1; i < list.length - 1; i++) {
        const mx = (list[i].x + list[i + 1].x) / 2;
        const my = (list[i].y + list[i + 1].y) / 2;
        d += ` Q${f(list[i].x)} ${f(list[i].y)} ${f(mx)} ${f(my)}`;
      }
      return `${d} L${f(list[list.length - 1].x)} ${f(list[list.length - 1].y)}`;
    },
    /** Scale the rope with the Walker (1 = walking size). */
    setSize(k: number) {
      size = k;
    },
    /** A point (world units) the tail flutters toward, or null. */
    setAttractor(p: { x: number; y: number } | null) {
      attractor = p;
    },
    /** Catch the tail end on a point (world units), or release it with null. */
    setTailPin(p: { x: number; y: number } | null) {
      if (p === null) {
        tailPin = null;
        slipped = false;
      } else if (!slipped) {
        tailPin = p;
      }
    },
    setVisible(on: boolean) {
      group.style.visibility = on ? '' : 'hidden';
    },
  };
}
