// The cursor: a 6 px ink dot leaving a faint pencil trail (last 20 positions, fading over 1 s).
// It turns red over interactive things. Pointer devices only; the trail is off with reduced motion.

import { CURSOR } from './config';

const INTERACTIVE =
  'a, button, [role="button"], input, select, textarea, label, [data-interactive]';

export function createCursor() {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.querySelector<HTMLCanvasElement>('.cursor-trail');
  const dot = document.querySelector<HTMLElement>('.cursor-dot');
  if (!fine.matches || !canvas || !dot) return { update() {} };

  document.documentElement.classList.add('has-cursor');
  const ctx = canvas.getContext('2d')!;
  const ink =
    getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#1b1b1b';
  const trail: { x: number; y: number; t: number }[] = [];
  let x = -100;
  let y = -100;
  let dirty = false;
  let painted = false;

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX;
      y = e.clientY;
      dirty = true;
      trail.push({ x, y, t: performance.now() });
      if (trail.length > CURSOR.trail) trail.shift();
      const over = (e.target as Element | null)?.closest?.(INTERACTIVE);
      dot.classList.toggle('is-over', Boolean(over));
      dot.classList.remove('is-away');
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => dot.classList.add('is-away'));

  return {
    update(now: number) {
      if (dirty) {
        dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        dirty = false;
      }
      // Drop points older than the fade time.
      while (trail.length && now - trail[0].t > CURSOR.fadeMs) trail.shift();
      if (reduce.matches || trail.length < 2) {
        if (painted) {
          ctx.clearRect(0, 0, innerWidth, innerHeight);
          painted = false;
        }
        return;
      }
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const age = (now - trail[i].t) / CURSOR.fadeMs;
        ctx.globalAlpha = Math.max(0, CURSOR.opacity * (1 - age) * (i / trail.length));
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      painted = true;
    },
  };
}
