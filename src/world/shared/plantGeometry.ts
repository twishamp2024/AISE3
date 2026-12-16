import {
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
} from 'three';
import { merge, paint, place, roughen, type FacetInfo } from '@/art/geometry';
import { PALETTE } from '@/art/palette';

/** Dimensions at scale 1, shared with the colliders. */
export const PINE = { trunkRadius: 0.24, canopyBase: 1.25, canopyHeight: 4.1, canopyRadius: 1.4 };
export const BROADLEAF = { trunkRadius: 0.22, canopyCenter: 3.05, canopyRadius: 1.4 };

export const PALM = { trunkRadius: 0.2, canopyCenter: 4.5, canopyRadius: 1.2 };

/** Lighter facets towards the sky, darker ones underneath. */
const topLit =
  (light: string, dark: string) =>
  ({ normal }: FacetInfo) =>
    normal.y > 0.35 ? light : dark;

const trunk = (radius: number, height: number) =>
  place(
    paint(
      roughen(new CylinderGeometry(radius * 0.7, radius * 1.2, height, 6), 0.03, 3),
      PALETTE.trunk,
    ),
    { at: [0, height / 2, 0] },
  );

export function pineGeometry(
  light: string = PALETTE.pineLight,
  dark: string = PALETTE.pine,
): BufferGeometry {
  const tiers: [base: number, height: number, radius: number][] = [
    [1.25, 1.9, 1.4],
    [2.35, 1.7, 1.12],
    [3.4, 1.95, 0.8],
  ];
  return merge([
    trunk(PINE.trunkRadius, 1.7),
    ...tiers.map(([base, height, radius], index) =>
      place(
        paint(
          roughen(new ConeGeometry(radius, height, 7), 0.11, 10 + index),
          topLit(light, dark),
        ),
        { at: [0, base + height / 2, 0], rotate: [0, index * 0.7, 0] },
      ),
    ),
  ]);
}

export function broadleafGeometry(light: string, dark: string): BufferGeometry {
  const clumps: [x: number, y: number, z: number, size: number][] = [
    [0, 3.15, 0, 1.25],
    [0.75, 2.75, 0.25, 0.85],
    [-0.65, 2.85, -0.4, 0.9],
  ];
  return merge([
    trunk(BROADLEAF.trunkRadius, 2.5),
    ...clumps.map(([x, y, z, size], index) =>
      place(
        paint(roughen(new IcosahedronGeometry(size, 1), 0.13, 20 + index), topLit(light, dark)),
        { at: [x, y, z] },
      ),
    ),
  ]);
}

export function bushGeometry(
  light: string = PALETTE.leafLight,
  dark: string = PALETTE.grassDeep,
): BufferGeometry {
  return merge(
    [
      [0, 0.28, 0, 0.5],
      [0.42, 0.2, 0.12, 0.34],
      [-0.3, 0.2, -0.28, 0.36],
    ].map(([x, y, z, size], index) =>
      place(
        paint(
          roughen(new IcosahedronGeometry(size, 1), 0.06, 30 + index),
          topLit(light, dark),
        ),
        { at: [x, y, z] },
      ),
    ),
  );
}

export const rockGeometry = (
  top: string = PALETTE.moss,
  side: string = PALETTE.stone,
  under: string = PALETTE.stoneDark,
) =>
  place(
    paint(roughen(new IcosahedronGeometry(1, 1), 0.2, 41), ({ normal }) =>
      normal.y > 0.8 ? top : normal.y > 0 ? side : under,
    ),
    { at: [0, 0.35, 0], scale: [1, 0.72, 0.85] },
  );

/**
 * Single triangles leaning outwards from one point. Each is wound both ways:
 * a double-sided material would light the back faces from below.
 */
function blades(count: number, height: number, width: number, lean: number, color: string) {
  const positions: number[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + i;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tall = height * (0.75 + ((i * 7) % 4) * 0.12);
    const left = [cos * 0.05 - sin * width, 0, sin * 0.05 + cos * width];
    const right = [cos * 0.05 + sin * width, 0, sin * 0.05 - cos * width];
    const tip = [cos * lean, tall, sin * lean];
    positions.push(...left, ...right, ...tip, ...right, ...left, ...tip);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  const painted = paint(geometry, color, 0.05);
  // Upward normals let blades take the same light as the ground they grow from.
  const normals = painted.getAttribute('normal');
  for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0);
  return painted;
}

export const grassGeometry = (color: string = PALETTE.grassLight) =>
  blades(5, 0.27, 0.03, 0.15, color);

export function flowerGeometry(petal: string): BufferGeometry {
  return merge([
    blades(2, 0.2, 0.02, 0.1, PALETTE.leaf),
    place(paint(new CylinderGeometry(0.011, 0.014, 0.34, 3), PALETTE.leaf), { at: [0, 0.17, 0] }),
    place(paint(new ConeGeometry(0.085, 0.07, 5), petal), {
      at: [0, 0.36, 0],
      rotate: [Math.PI, 0, 0],
    }),
    place(paint(new IcosahedronGeometry(0.028, 0), PALETTE.petalGold), { at: [0, 0.4, 0] }),
  ]);
}

/** Adds both windings of a triangle, for thin leaves lit the same either side. */
const twoSided = (a: number[], b: number[], c: number[]) => [...a, ...b, ...c, ...b, ...a, ...c];

/** A leaning trunk with a crown of broad, drooping fronds. */
export function palmGeometry(light: string, dark: string): BufferGeometry {
  const lean = 0.22;
  const trunk = [0, 1, 2, 3].map((index) =>
    place(paint(new CylinderGeometry(0.13, 0.2 - index * 0.015, 1.2, 6), PALETTE.trunk, 0.05), {
      at: [index * index * lean * 0.3, 0.55 + index * 1.12, 0],
      rotate: [0, index * 0.5, -index * lean * 0.3],
    }),
  );
  const crown: [number, number, number] = [0.72, 4.5, 0];
  const fronds = Array.from({ length: 8 }, (_, index) => {
    const angle = (index / 8) * Math.PI * 2 + (index % 2) * 0.2;
    const reach = 2 + (index % 3) * 0.25;
    const droop = index % 2 ? -0.75 : -0.25;
    const points = [
      ...twoSided([0, 0, 0], [reach * 0.5, 0.42, -0.34], [reach * 0.5, 0.55, 0]),
      ...twoSided([0, 0, 0], [reach * 0.5, 0.55, 0], [reach * 0.5, 0.42, 0.34]),
      ...twoSided([reach * 0.5, 0.42, -0.34], [reach, droop, 0], [reach * 0.5, 0.55, 0]),
      ...twoSided([reach * 0.5, 0.55, 0], [reach, droop, 0], [reach * 0.5, 0.42, 0.34]),
    ];
    const frond = new BufferGeometry();
    frond.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    const painted = paint(frond, index % 2 ? dark : light, 0.05);
    return place(painted, { at: crown, rotate: [0, angle, 0] });
  });
  return merge([...trunk, ...fronds]);
}

/** A ribbed column with two raised arms. */
export function cactusGeometry(light: string, dark: string): BufferGeometry {
  const limb = (radius: number, height: number, at: [number, number, number], lean = 0) =>
    place(
      paint(new CylinderGeometry(radius * 0.8, radius, height, 7), ({ normal }) =>
        normal.y > 0.5 || Math.sin(Math.atan2(normal.z, normal.x) * 3.5) > 0 ? light : dark,
      ),
      { at, rotate: [0, 0, lean] },
    );
  return merge([
    limb(0.3, 2.7, [0, 1.3, 0]),
    limb(0.16, 0.65, [0.45, 1.25, 0], -Math.PI / 2),
    limb(0.17, 1, [0.74, 1.7, 0]),
    limb(0.15, 0.55, [-0.4, 0.9, 0], Math.PI / 2),
    limb(0.16, 0.8, [-0.66, 1.25, 0]),
  ]);
}

/** Dimensions at scale 1, shared with the colliders. */
export const GIANT_CAP = {
  trunkRadius: 0.34,
  canopyCenter: 4.1,
  canopyRadius: 1.75,
  canopyThickness: 1.4,
};

/** An alien plant: a pale stem, a wide faceted cap and glowing beads. */
export function giantCapGeometry(
  cap: { light: string; dark: string; under: string },
  stem: string,
): BufferGeometry {
  const height = GIANT_CAP.canopyCenter;
  const dome = roughen(new IcosahedronGeometry(1.9, 1), 0.1, 51);
  return merge([
    place(paint(roughen(new CylinderGeometry(0.22, 0.46, height, 7, 3), 0.06, 50), stem), {
      at: [0, height / 2 - 0.1, 0],
    }),
    place(
      paint(dome, ({ normal }) =>
        normal.y > 0.45 ? cap.light : normal.y > -0.1 ? cap.dark : cap.under,
      ),
      { at: [0, height, 0], scale: [1, 0.5, 1] },
    ),
  ]);
}
