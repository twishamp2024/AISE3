import {
  ConeGeometry, CylinderGeometry, IcosahedronGeometry, OctahedronGeometry, TorusGeometry, type BufferGeometry,
} from 'three';
import { merge, paint, place, roughen, taperedBox, type FacetInfo } from '@/art/geometry';
import type { ModelPart } from '../formats/model';
import { radians } from '../formats/shared';

/** Fits a shape that reaches 0.5 each way into a size, standing on y = 0. */
const fit = (geometry: BufferGeometry, [width, height, depth]: ModelPart['size']) =>
  place(geometry, { at: [0, height / 2, 0], scale: [width, height, depth] });

/** One part in its place, not yet painted. */
export function partGeometry(part: ModelPart, seed: number): BufferGeometry {
  const { shape, size, at, turn, sides, taper, wear } = part;
  const [width, height, depth] = size;
  const solid = {
    block: () => taperedBox([width, depth], [width * taper, depth * taper], height),
    column: () => fit(new CylinderGeometry(0.5 * taper, 0.5, 1, sides), size),
    cone: () => fit(new ConeGeometry(0.5, 1, sides), size),
    crystal: () => fit(new OctahedronGeometry(0.5), size),
    rock: () => fit(new IcosahedronGeometry(0.5, 1), size),
    ring: () => fit(new TorusGeometry(0.4, 0.1, 5, 12).scale(1, 1, 5), size),
  }[shape]();
  return place(roughen(solid, wear * Math.min(...size), seed), { at, rotate: [radians(turn[0]), radians(turn[1]), radians(turn[2])] });
}

const lit = ([top, side, under]: ModelPart['color']) => ({ normal }: FacetInfo) =>
  normal.y > 0.45 ? top : normal.y < -0.45 ? under : side;

export interface ModelGeometry {
  solid: BufferGeometry | null;
  /** The parts that shine. */
  glow: BufferGeometry | null;
}

const joined = (parts: BufferGeometry[]) => (parts.length ? merge(parts) : null);

export function modelGeometry(parts: readonly ModelPart[]): ModelGeometry {
  const painted = parts.map((part, index) => ({ glows: part.glows, geometry: paint(partGeometry(part, index), lit(part.color)) }));
  return {
    solid: joined(painted.filter(({ glows }) => !glows).map(({ geometry }) => geometry)),
    glow: joined(painted.filter(({ glows }) => glows).map(({ geometry }) => geometry)),
  };
}

/** For `useDisposable`. */
export const disposableModel = (parts: readonly ModelPart[]) => {
  const model = modelGeometry(parts);
  return {
    ...model,
    dispose: () => {
      model.solid?.dispose();
      model.glow?.dispose();
    },
  };
};

/** How much room a model takes up, for pointing at it and keeping plants away. */
export function measure(parts: readonly ModelPart[]): { radius: number; bottom: number; top: number } {
  let radius = 0;
  let bottom = Infinity;
  let top = -Infinity;
  parts.forEach((part, index) => {
    const geometry = partGeometry(part, index);
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      radius = Math.max(radius, Math.hypot(position.getX(i), position.getZ(i)));
      bottom = Math.min(bottom, position.getY(i));
      top = Math.max(top, position.getY(i));
    }
    geometry.dispose();
  });
  return { radius, bottom, top };
}
