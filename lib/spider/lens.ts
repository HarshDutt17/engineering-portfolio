import type { PerspectiveCamera } from 'three';

/** A drawing on the page: its size, its scale, and where its axis meets the horizon (CSS pixels). */
export type Frame = { w: number; h: number; scale: number; x: number; y: number };

/**
 * An off-axis lens. The camera never turns: the vanishing point is put where the layout
 * wants it, verticals stay true, and whatever stands at `pivot` holds still on the page
 * while the eye moves and everything beyond it slides.
 */
export function aimLens(camera: PerspectiveCamera, frame: Frame, focalLength: number, pivot: number) {
  const { w, h, scale } = frame;
  const focal = focalLength * scale;
  const cx = frame.x + (camera.position.x * focal) / pivot;
  const cy = frame.y - (camera.position.y * focal) / pivot;
  const [near, far] = [0.5, 120];
  camera.projectionMatrix.makePerspective((-cx * near) / focal, ((w - cx) * near) / focal, (cy * near) / focal, (-(h - cy) * near) / focal, near, far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
