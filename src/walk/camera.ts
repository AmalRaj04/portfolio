// The camera: a transform on the world group that follows the Walker with a soft lag.

import { CAMERA, STAGE } from './config';

export function createCamera(world: SVGGElement) {
  let x = 0;
  let y = 0;
  let primed = false;

  return {
    /** Follow point (world units). dtMs is the frame time, so the lag feels the same at any fps. */
    follow(tx: number, ty: number, dtMs: number, anchorY: number = CAMERA.anchorY) {
      const goalX = tx - STAGE.w * CAMERA.anchorX;
      const goalY = ty - STAGE.h * anchorY;
      if (!primed) {
        x = goalX;
        y = goalY;
        primed = true;
      } else {
        const k = 1 - Math.pow(1 - CAMERA.lerp, dtMs / (1000 / 60));
        x += (goalX - x) * k;
        y += (goalY - y) * k;
      }
      world.setAttribute('transform', `translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`);
    },
    /** Left edge of the view in world units. */
    get x() {
      return x;
    },
    get y() {
      return y;
    },
  };
}
