import { useFrame } from '@react-three/fiber';
import { CuboidCollider, CylinderCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useMemo, useRef, useState } from 'react';
import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three';
import { paint } from '@/art/geometry';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { CONTROL_ROOM, FLOOR, HALL } from '../factoryLayout';
import { YARD_HEIGHT } from '../terrain';
import { weightAt } from './drive';
import { drive, useFactoryStore } from './factoryStore';

/** Small things nobody fixed down. In the factory's own coordinates, resting where they lie. */
interface Loose {
  shape: 'box' | 'tin';
  size: readonly [number, number, number];
  at: readonly [number, number, number];
  yaw: number;
  color: string;
}

const BENCH = FLOOR + 0.86;
const TABLE = CONTROL_ROOM.floor + 0.78;

export const CARGO: readonly Loose[] = [
  // On the workbench under the windows
  { shape: 'tin', size: [0.16, 0.2, 0.16], at: [-8.1, BENCH, 5.05], yaw: 0, color: PALETTE.canvasShade },
  { shape: 'box', size: [0.34, 0.08, 0.12], at: [-7.4, BENCH, 4.95], yaw: 0.6, color: PALETTE.steelDark },
  { shape: 'tin', size: [0.1, 0.12, 0.1], at: [-6.6, BENCH, 5.25], yaw: 0, color: PALETTE.brass },
  { shape: 'box', size: [0.28, 0.02, 0.2], at: [-5.95, BENCH, 4.9], yaw: -0.3, color: PALETTE.petalWhite },
  // About the floor of the hall
  { shape: 'box', size: [0.55, 0.45, 0.55], at: [9.6, FLOOR, 2.6], yaw: 0.4, color: PALETTE.wood },
  { shape: 'box', size: [0.4, 0.32, 0.4], at: [9.9, FLOOR + 0.45, 2.55], yaw: -0.2, color: PALETTE.woodDark },
  { shape: 'tin', size: [0.36, 0.42, 0.36], at: [5.9, FLOOR, 4.7], yaw: 0, color: PALETTE.iron },
  { shape: 'tin', size: [0.22, 0.28, 0.22], at: [3.2, FLOOR, 4.1], yaw: 0, color: PALETTE.scarf },
  { shape: 'box', size: [0.5, 0.06, 0.12], at: [1.6, FLOOR, -1.2], yaw: 1.1, color: PALETTE.steel },
  { shape: 'box', size: [0.3, 0.3, 0.3], at: [-1.5, FLOOR, -3.8], yaw: 0.8, color: PALETTE.rustedSteel },
  // In the control room, within sight of the stool
  { shape: 'tin', size: [0.11, 0.13, 0.11], at: [10.85, TABLE, -4.62], yaw: 0, color: PALETTE.petalWhite },
  { shape: 'box', size: [0.24, 0.015, 0.32], at: [11.18, TABLE + 0.02, -3.32], yaw: 0.25, color: PALETTE.canvas },
  { shape: 'box', size: [0.2, 0.012, 0.28], at: [10.95, TABLE + 0.04, -3.3], yaw: -0.4, color: PALETTE.petalWhite },
];

interface Pose {
  position: [number, number, number];
  rotation: [number, number, number, number];
  linear: [number, number, number];
  angular: [number, number, number];
}

/** Where each thing is, so the factory built in the next place puts it back there. */
const poses = new Map<number, Pose>();

function geometryOf({ shape, size: [w, h, d], color }: Loose): BufferGeometry {
  return shape === 'tin' ? paint(new CylinderGeometry(w / 2, w / 2, h, 8), color) : paint(new BoxGeometry(w, h, d), color);
}

/** One push each way when weight goes, so things drift instead of hanging still. */
function kickOf(index: number) {
  const random = createRandom(301 + index);
  const spread = (scale: number) => (random() - 0.5) * scale;
  return { up: 0.35 + random() * 0.35, side: [spread(0.3), spread(0.3)] as const, spin: [spread(1.2), spread(1.2), spread(1.2)] as const };
}

function Thing({ loose, index }: { loose: Loose; index: number }) {
  const body = useRef<RapierRigidBody>(null);
  const shape = useDisposable(() => geometryOf(loose));
  const state = useRef({ weight: 1, kicked: false });
  const kick = useMemo(() => kickOf(index), [index]);
  const [w, h, d] = loose.size;
  // Read once, as the thing is put back where it was.
  const [start] = useState(() => poses.get(index) ?? null);

  useFrame(() => {
    const current = body.current;
    if (!current) return;
    const { phase } = useFactoryStore.getState();
    const weight = weightAt(phase, drive.elapsed);
    const memory = state.current;
    if (Math.abs(weight - memory.weight) > 0.01 || (weight === 1) !== (memory.weight === 1)) {
      memory.weight = weight;
      current.setGravityScale(weight, true);
      // Air holds them back a little, so the float stays slow.
      current.setLinearDamping(weight < 0.99 ? 0.18 : 0.05);
      current.setAngularDamping(weight < 0.99 ? 0.25 : 0.05);
    }
    if (weight < 0.6 && !memory.kicked) {
      memory.kicked = true;
      const mass = current.mass();
      current.applyImpulse({ x: kick.side[0] * mass, y: kick.up * mass, z: kick.side[1] * mass }, true);
      current.applyTorqueImpulse({ x: kick.spin[0] * mass * 0.02, y: kick.spin[1] * mass * 0.02, z: kick.spin[2] * mass * 0.02 }, true);
    }
    if (phase === 'idle') memory.kicked = false;

    const position = current.translation();
    const rotation = current.rotation();
    const linear = current.linvel();
    const angular = current.angvel();
    poses.set(index, {
      position: [position.x, position.y, position.z],
      rotation: [rotation.x, rotation.y, rotation.z, rotation.w],
      linear: [linear.x, linear.y, linear.z],
      angular: [angular.x, angular.y, angular.z],
    });
  });

  const [x, y, z] = loose.at;
  const position = start?.position ?? [HALL.x + x, YARD_HEIGHT + y + h / 2 + 0.005, HALL.z + z];
  const collider = { collisionGroups: ColliderGroup.loose, friction: 0.8, restitution: 0.15 };
  return (
    <RigidBody
      ref={body}
      type="dynamic"
      colliders={false}
      position={position}
      quaternion={start?.rotation}
      rotation={start ? undefined : [0, loose.yaw, 0]}
      // Rapier's wrapper applies these whenever they are present, even undefined.
      {...(start && { linearVelocity: start.linear, angularVelocity: start.angular })}
      ccd
    >
      <mesh geometry={shape} material={facetMaterial} castShadow />
      {loose.shape === 'tin' ? (
        <CylinderCollider args={[h / 2, w / 2]} {...collider} />
      ) : (
        <CuboidCollider args={[w / 2, Math.max(h, 0.03) / 2, d / 2]} {...collider} />
      )}
    </RigidBody>
  );
}

/**
 * Whatever is loose in the factory. Each piece is a body that falls, rests and,
 * when weight goes, drifts. Rendered outside the factory's own group.
 */
export function LooseCargo() {
  return (
    <>
      {CARGO.map((loose, index) => (
        <Thing key={index} loose={loose} index={index} />
      ))}
    </>
  );
}
