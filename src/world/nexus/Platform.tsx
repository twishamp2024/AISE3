import { CylinderCollider } from '@react-three/rapier';
import { Color, LatheGeometry, Vector2 } from 'three';
import { paint, type FacetInfo } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { DIMENSION_IDS, type DimensionId } from '@/systems/dimensions/catalogue';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { PLATFORM_RADIUS, PORTAL_DISTANCE, portalAngle } from './layout';

/** The ground each world has sent through its portal. */
const GROUNDS: Record<DimensionId, readonly [string, string]> = {
  'forgotten-ruins': [PALETTE.jungle, PALETTE.jungleLight],
  'red-frontier': [PALETTE.rust, PALETTE.rustLight],
  'frozen-outpost': [PALETTE.snowField, PALETTE.snowBlue],
  'iron-district': [PALETTE.yard, PALETTE.yardDark],
  'unknown-planet': [PALETTE.alienSoil, PALETTE.alienSoilLight],
};

const SPILL_RADIUS = 7;
const SIDES = 50;

function platformColor({ center: { x, y, z }, normal }: FacetInfo): Color {
  const patch = hashPoint(x, y, z, 81);
  if (normal.y < 0.5) return new Color(patch > 0 ? PALETTE.nexusRock : PALETTE.nexusRockDark);

  for (const [index, id] of DIMENSION_IDS.entries()) {
    const angle = portalAngle(index);
    const along = x * Math.sin(angle) - z * Math.cos(angle);
    const across = Math.abs(x * Math.cos(angle) + z * Math.sin(angle));
    const toPortal = Math.hypot(along - PORTAL_DISTANCE, across);
    if (toPortal < SPILL_RADIUS + patch * 1.1) return new Color(GROUNDS[id][patch > 0.1 ? 1 : 0]);
    if (along > 3 && across < 1.15) return new Color(PALETTE.nexusPath);
  }
  return new Color(patch > 0.1 ? PALETTE.nexusTile : PALETTE.nexusTileDark);
}

/** A round slab of rock: level on top, ragged underneath. */
function platformGeometry() {
  const profile: Vector2[] = [];
  for (let radius = 0; radius < PLATFORM_RADIUS; radius += 1.5) profile.push(new Vector2(radius, 0));
  profile.push(new Vector2(PLATFORM_RADIUS, 0));
  for (const [radius, depth] of [[20.4, -1.4], [17, -3.4], [12.5, -7], [8, -10], [4.5, -14.5], [0, -19]]) {
    profile.push(new Vector2(radius, depth));
  }
  // Points run from the underside up, so the surface faces outwards.
  const shape = new LatheGeometry(profile.reverse(), SIDES);
  const position = shape.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const radius = Math.hypot(x, z);
    if (radius < 0.01) continue;
    const wander = y < -0.5 ? 1.5 : radius > 2 ? 0.38 : 0;
    position.setX(i, x + hashPoint(x, y, z, 82) * wander);
    position.setZ(i, z + hashPoint(x, y, z, 83) * wander);
    if (y < -0.5) position.setY(i, y + hashPoint(x, y, z, 84) * 0.9);
  }
  return paint(shape, platformColor, 0.018);
}

const PLINTH: Block[] = [
  { at: [0, 0, 0], size: [7, 0.28, 7], sides: 10, color: PALETTE.gate, taper: 0.97 },
  { at: [0, 0.28, 0], size: [5, 0.26, 5], sides: 10, color: PALETTE.nexusPath, taper: 0.96 },
  { at: [0, 0.54, 0], size: [1.7, 0.75, 1.7], sides: 5, color: PALETTE.gateShade, taper: 0.7 },
  { at: [0, 1.29, 0], size: [1.3, 0.12, 1.3], sides: 5, color: PALETTE.brass },
];

export function Platform() {
  const geometry = useDisposable(platformGeometry);
  return (
    <>
      <mesh geometry={geometry} material={facetMaterial} castShadow receiveShadow />
      <CylinderCollider
        args={[1, PLATFORM_RADIUS]}
        position={[0, -1, 0]}
        collisionGroups={ColliderGroup.solid}
      />
      <Blocks blocks={PLINTH} />
    </>
  );
}
