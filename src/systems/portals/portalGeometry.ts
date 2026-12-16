import { BufferAttribute, BufferGeometry, OctahedronGeometry, TorusGeometry } from 'three';
import { merge, paint, place, taperedBox, type FacetInfo } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { CATALOGUE, DIMENSION_IDS } from '@/systems/dimensions/catalogue';
import { PORTAL } from './portalLayout';

const RING_RADIUS = PORTAL.openingRadius + 0.24;

const gateColor = ({ normal }: FacetInfo) =>
  normal.y > 0.5 ? PALETTE.gateEdge : normal.z > 0.2 ? PALETTE.gate : PALETTE.gateShade;

const slab = (size: [number, number, number], at: [number, number, number], taper = 0.95) =>
  place(
    paint(taperedBox([size[0], size[2]], [size[0] * taper, size[2] * taper], size[1]), gateColor),
    { at },
  );

/** Every portal in the game is the same machine, whatever world it stands in. */
export function gateGeometry(): BufferGeometry {
  const { centerHeight: y } = PORTAL;
  const collars = [0, 1, 2, 3, 4].map((index) => {
    const angle = Math.PI / 2 + (index / 5) * Math.PI * 2 + Math.PI / 5;
    return place(paint(taperedBox([0.5, 0.66], [0.4, 0.56], 0.3), PALETTE.brass), {
      at: [Math.cos(angle) * (RING_RADIUS - 0.13), y + Math.sin(angle) * (RING_RADIUS - 0.13), 0],
      rotate: [0, 0, angle - Math.PI / 2],
    });
  });
  return merge([
    slab([4.6, 0.2, 2.8], [0, 0, 0]),
    slab([3.5, 0.18, 2], [0, 0.2, 0]),
    slab([0.7, 1.15, 1.1], [-1.5, 0.3, 0], 0.6),
    slab([0.7, 1.15, 1.1], [1.5, 0.3, 0], 0.6),
    place(paint(new TorusGeometry(RING_RADIUS, 0.3, 4, 15), gateColor), { at: [0, y, 0] }),
    ...collars,
  ]);
}

/** Five stones on the ring, one in the colour of each dimension. */
export function gateStonesGeometry(): BufferGeometry {
  return merge(
    DIMENSION_IDS.map((id, index) => {
      const angle = Math.PI / 2 - (index / DIMENSION_IDS.length) * Math.PI * 2;
      const reach = RING_RADIUS + 0.3;
      return place(paint(new OctahedronGeometry(0.17).scale(0.8, 1.4, 0.8), CATALOGUE[id].accent, 0.09), {
        at: [Math.cos(angle) * reach, PORTAL.centerHeight + Math.sin(angle) * reach, 0],
        rotate: [0, 0, angle - Math.PI / 2],
      });
    }),
  );
}

/**
 * A disc of triangles for the energy surface. Each triangle carries a `shade`
 * so the shader can colour it flat.
 */
export function energyGeometry(): BufferGeometry {
  const rings = 6;
  const sides = 20;
  const corners: number[] = [];
  const shades: number[] = [];
  const corner = (ring: number, side: number) => {
    const radius = (ring / rings) * PORTAL.openingRadius;
    const angle = ((side + (ring % 2) * 0.5) / sides) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
  };
  const add = (...points: number[][]) => {
    corners.push(...points.flat());
    const shade = hashPoint(points[0][0] + points[1][0], points[1][1], points[2][0], 5) * 0.5 + 0.5;
    shades.push(shade, shade, shade);
  };
  for (let ring = 0; ring < rings; ring++) {
    for (let side = 0; side < sides; side++) {
      const shift = ring % 2;
      if (ring > 0) add(corner(ring, side), corner(ring + 1, side + shift), corner(ring, side + 1));
      add(corner(ring, side + 1 - shift), corner(ring + 1, side), corner(ring + 1, side + 1));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  geometry.setAttribute('shade', new BufferAttribute(new Float32Array(shades), 1));
  return geometry;
}
