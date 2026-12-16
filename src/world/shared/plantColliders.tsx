import { BallCollider, ConeCollider, ConvexHullCollider, CylinderCollider } from '@react-three/rapier';
import { useMemo } from 'react';
import type { BufferGeometry } from 'three';
import { ColliderGroup } from '@/config/collisionGroups';
import { PLAYER } from '@/config/player';
import type { Instance } from './Instances';
import { BROADLEAF, GIANT_CAP, PALM, PINE } from './plantGeometry';

/** Smaller rocks than this are scenery that the explorer steps over. */
const SOLID_ROCK_SCALE = 0.45;

/** Space needed above the hat, in metres. */
const HEADROOM = 0.15;

const ROUND_CANOPIES = { broadleaf: BROADLEAF, palm: PALM };
const TRUNKS = { pine: PINE, giantCap: GIANT_CAP, ...ROUND_CANOPIES };

export type TreeKind = keyof typeof TRUNKS;

/**
 * High canopies only affect the camera, so you can walk underneath. Low ones
 * stop the explorer too: otherwise the view would end up inside the leaves.
 */
const canopyGroup = (underside: number) =>
  underside < PLAYER.height + HEADROOM ? ColliderGroup.lowCanopy : ColliderGroup.canopy;

function CanopyCollider({ kind, scale }: { kind: TreeKind; scale: number }) {
  if (kind === 'pine') {
    return (
      <ConeCollider
        args={[(PINE.canopyHeight / 2) * scale, PINE.canopyRadius * scale]}
        position={[0, (PINE.canopyBase + PINE.canopyHeight / 2) * scale, 0]}
        collisionGroups={canopyGroup(PINE.canopyBase * scale)}
      />
    );
  }
  if (kind === 'giantCap') {
    const { canopyCenter, canopyRadius, canopyThickness } = GIANT_CAP;
    return (
      <CylinderCollider
        args={[(canopyThickness / 2) * scale, canopyRadius * scale]}
        position={[0, canopyCenter * scale, 0]}
        collisionGroups={canopyGroup((canopyCenter - canopyThickness / 2) * scale)}
      />
    );
  }
  const { canopyCenter, canopyRadius } = ROUND_CANOPIES[kind];
  return (
    <BallCollider
      args={[canopyRadius * scale]}
      position={[0, canopyCenter * scale, 0]}
      collisionGroups={canopyGroup((canopyCenter - canopyRadius) * scale)}
    />
  );
}

export function TreeColliders({ items, kind }: { items: readonly Instance[]; kind: TreeKind }) {
  const { trunkRadius } = TRUNKS[kind];
  return items.map(({ position: [x, y, z], scale }, index) => (
    <group key={index} position={[x, y, z]}>
      <CylinderCollider
        args={[scale, trunkRadius * scale]}
        position={[0, scale, 0]}
        collisionGroups={ColliderGroup.solid}
      />
      <CanopyCollider kind={kind} scale={scale} />
    </group>
  ));
}

export function RockColliders({ items, geometry }: { items: readonly Instance[]; geometry: BufferGeometry }) {
  const solid = useMemo(() => {
    const corners = geometry.getAttribute('position').array;
    return items
      .filter(({ scale }) => scale >= SOLID_ROCK_SCALE)
      .map((item) => ({ ...item, hull: Float32Array.from(corners, (value) => value * item.scale) }));
  }, [items, geometry]);

  return solid.map(({ position, yaw, hull }, index) => (
    <ConvexHullCollider
      key={index}
      args={[hull]}
      position={position as [number, number, number]}
      rotation={[0, yaw, 0]}
      collisionGroups={ColliderGroup.solid}
    />
  ));
}
