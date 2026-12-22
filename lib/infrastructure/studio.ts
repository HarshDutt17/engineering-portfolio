/** Dark's studio: a dim room with a few very large, soft panels, for reflections and fill. */

import {
  AdditiveBlending,
  BackSide,
  Color,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type WebGLRenderer,
} from 'three';

export const OBSIDIAN = '#101112';

export function buildEnvironment(renderer: WebGLRenderer) {
  const room = new Scene();
  const sphere = new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: new Color(0.018, 0.019, 0.02), side: BackSide }));
  room.add(sphere);
  const plane = new PlaneGeometry(1, 1);
  const materials: MeshBasicMaterial[] = [];
  const panel = (w: number, h: number, x: number, y: number, z: number, c: [number, number, number]) => {
    const m = new MeshBasicMaterial({ color: new Color(...c), blending: AdditiveBlending });
    materials.push(m);
    const mesh = new Mesh(plane, m);
    mesh.scale.set(w, h, 1);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(16, 8, 0, 14, 3, [0.75, 0.74, 0.71]); // overhead
  panel(5, 14, -13, 2, 6, [0.42, 0.4, 0.37]); // key side
  panel(2.5, 12, 14, 0, -3, [0.26, 0.28, 0.29]); // side fill
  panel(12, 9, -5, 8, 15, [0.2, 0.198, 0.19]); // behind the reader, for faces square to the page
  panel(14, 3, 3, -11, 8, [0.05, 0.045, 0.04]); // floor bounce
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.06);
  pmrem.dispose();
  plane.dispose();
  sphere.geometry.dispose();
  (sphere.material as MeshBasicMaterial).dispose();
  materials.forEach((m) => m.dispose());
  return target;
}
