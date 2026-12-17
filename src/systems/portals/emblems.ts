import { Color, OctahedronGeometry, type BufferGeometry } from 'three';
import { merge, paint, place, taperedBox, type FacetInfo } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { placeInfo, type PlaceId } from '@/systems/dimensions/catalogue';
import { displays, type EmblemPart } from './displays';

/** A simple block for emblems, standing on y = 0. */
export const emblemBox = (width: number, height: number, depth: number, taper = 1) =>
  taperedBox([width, depth], [width * taper, depth * taper], height);

/** For places without a model of their own. */
const plainCrystal = (): EmblemPart[] => [[new OctahedronGeometry(0.18).scale(1, 1.5, 1), { at: [0, 0.27, 0] }]];

const mix = (from: string, to: string, amount: number) =>
  new Color(from).lerp(new Color(to), amount);

export function emblemGeometry(id: PlaceId): BufferGeometry {
  const { accent } = placeInfo(id);
  const shades = { top: mix(accent, '#ffffff', 0.55), front: accent, side: mix(accent, PALETTE.hologramGlass, 0.4) };
  const color = ({ normal }: FacetInfo) =>
    normal.y > 0.45 ? shades.top : normal.z + normal.x * 0.4 > 0.2 ? shades.front : shades.side;
  const emblem = displays.has(id) ? displays.get(id).emblem : plainCrystal;
  return merge(emblem().map(([shape, placement = {}]) => paint(place(shape, placement), color, 0.04)));
}
