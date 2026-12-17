import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  RingGeometry,
} from 'three';
import type { BufferGeometry } from 'three';
import { merge, paint, place, taperedBox, type FacetInfo, type Placement } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { placeInfo, type PlaceId } from '@/systems/dimensions/catalogue';

type Part = [geometry: BufferGeometry, placement?: Placement];

const box = (width: number, height: number, depth: number, taper = 1) =>
  taperedBox([width, depth], [width * taper, depth * taper], height);

/** Tiny models of each place, about 60 cm wide and standing on y = 0. */
const PARTS: Partial<Record<PlaceId, () => Part[]>> = {
  nexus: () => [
    [new CylinderGeometry(0.28, 0.2, 0.06, 5), { at: [0, 0.16, 0] }],
    [new ConeGeometry(0.2, 0.22, 5), { at: [0, 0.03, 0], rotate: [Math.PI, 0, 0] }],
    [new OctahedronGeometry(0.1).scale(1, 1.6, 1), { at: [0, 0.4, 0] }],
  ],
  'forgotten-ruins': () => [
    [box(0.56, 0.06, 0.4)],
    [box(0.48, 0.06, 0.32), { at: [0, 0.06, 0] }],
    [new CylinderGeometry(0.035, 0.04, 0.26, 6), { at: [-0.18, 0.25, 0] }],
    [new CylinderGeometry(0.035, 0.04, 0.26, 6), { at: [0, 0.25, 0] }],
    [new CylinderGeometry(0.035, 0.04, 0.16, 6), { at: [0.18, 0.2, 0] }],
    [box(0.32, 0.07, 0.16), { at: [-0.09, 0.38, 0] }],
  ],
  'red-frontier': () => [
    [new CylinderGeometry(0.1, 0.2, 0.28, 7), { at: [-0.16, 0.14, 0] }],
    [new CylinderGeometry(0.08, 0.11, 0.16, 7), { at: [0.2, 0.08, -0.06] }],
    [box(0.03, 0.36, 0.03), { at: [0.1, 0, 0.1] }],
    [box(0.03, 0.36, 0.03), { at: [0.24, 0, 0.1] }],
    [box(0.24, 0.1, 0.18), { at: [0.17, 0.36, 0.1] }],
    [new ConeGeometry(0.19, 0.1, 4), { at: [0.17, 0.51, 0.1], rotate: [0, Math.PI / 4, 0] }],
  ],
  'frozen-outpost': () => [
    [new ConeGeometry(0.24, 0.46, 6), { at: [-0.12, 0.23, -0.06] }],
    [new ConeGeometry(0.15, 0.28, 6), { at: [0.08, 0.14, -0.1] }],
    [box(0.24, 0.12, 0.18), { at: [0.16, 0, 0.1] }],
    [box(0.28, 0.1, 0.22, 0.3), { at: [0.16, 0.12, 0.1] }],
  ],
  'iron-district': () => [
    [box(0.4, 0.2, 0.28), { at: [-0.06, 0, 0] }],
    [box(0.13, 0.1, 0.28, 0.3), { at: [-0.19, 0.2, 0] }],
    [box(0.13, 0.1, 0.28, 0.3), { at: [-0.06, 0.2, 0] }],
    [box(0.13, 0.1, 0.28, 0.3), { at: [0.07, 0.2, 0] }],
    [new CylinderGeometry(0.035, 0.05, 0.5, 7), { at: [0.22, 0.25, 0] }],
  ],
  'unknown-planet': () => [
    [new IcosahedronGeometry(0.17, 1), { at: [0, 0.27, 0] }],
    [new RingGeometry(0.22, 0.32, 14), { at: [0, 0.27, 0], rotate: [1.15, 0.25, 0] }],
    [new RingGeometry(0.22, 0.32, 14), { at: [0, 0.27, 0], rotate: [1.15 + Math.PI, -0.25, 0] }],
  ],
  glade: () => [[new ConeGeometry(0.2, 0.5, 7), { at: [0, 0.25, 0] }]],
};

/** For places without a model of their own. */
const plainCrystal = (): Part[] => [[new OctahedronGeometry(0.18).scale(1, 1.5, 1), { at: [0, 0.27, 0] }]];

const mix = (from: string, to: string, amount: number) =>
  new Color(from).lerp(new Color(to), amount);

export function emblemGeometry(id: PlaceId): BufferGeometry {
  const { accent } = placeInfo(id);
  const shades = { top: mix(accent, '#ffffff', 0.55), front: accent, side: mix(accent, PALETTE.hologramGlass, 0.4) };
  const color = ({ normal }: FacetInfo) =>
    normal.y > 0.45 ? shades.top : normal.z + normal.x * 0.4 > 0.2 ? shades.front : shades.side;
  return merge((PARTS[id] ?? plainCrystal)().map(([shape, placement = {}]) => paint(place(shape, placement), color, 0.04)));
}
