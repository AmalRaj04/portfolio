// The camera: a transform on the world group that follows the Walker with a soft lag.
// It keeps the Walker at an anchor (35% from the left / 72% from the top on flat stretches,
// 60% from the top on the stairs) and can blend toward a focus with a zoom (the staircase
// overview). The zoom is also published as --cam-zoom so line weight stays constant.

import { CAMERA, STAGE } from './config';

export interface CameraTarget {
  /** Walker position, world units. */
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  /** Optional focus to blend toward (0 = follow the Walker, 1 = at the focus). */
  focus?: { x: number; y: number; zoom: number; mix: number } | null;
}

export function createCamera(world: SVGGElement, frame: HTMLElement) {
  // View centre and zoom.
  let cx = 0;
  let cy = 0;
  let z = 1;
  let primed = false;
  let lastZoom = '';

  return {
    follow(t: CameraTarget, dtMs: number) {
      let gx = t.x - STAGE.w * t.anchorX + STAGE.w / 2;
      let gy = t.y - STAGE.h * t.anchorY + STAGE.h / 2;
      let gz = 1;
      const f = t.focus;
      if (f && f.mix > 0) {
        gx += (f.x - gx) * f.mix;
        gy += (f.y - gy) * f.mix;
        gz += (f.zoom - 1) * f.mix;
      }
      if (!primed) {
        cx = gx;
        cy = gy;
        z = gz;
        primed = true;
      } else {
        const k = 1 - Math.pow(1 - CAMERA.lerp, dtMs / (1000 / 60));
        cx += (gx - cx) * k;
        cy += (gy - cy) * k;
        z += (gz - z) * k;
      }
      const tx = STAGE.w / 2 - cx * z;
      const ty = STAGE.h / 2 - cy * z;
      world.setAttribute(
        'transform',
        `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${z.toFixed(4)})`,
      );
      const zs = z.toFixed(3);
      if (zs !== lastZoom) {
        frame.style.setProperty('--cam-zoom', zs);
        lastZoom = zs;
      }
    },
    /** The part of the world inside the 16:9 frame, world units. */
    view() {
      return {
        x: cx - STAGE.w / (2 * z),
        y: cy - STAGE.h / (2 * z),
        w: STAGE.w / z,
        h: STAGE.h / z,
      };
    },
    get zoom() {
      return z;
    },
    get centreX() {
      return cx;
    },
  };
}
