import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';
import { useDisposable } from '@/art/useDisposable';
import { FrameOrder } from '@/config/frameOrder';
import { ExplorerGear } from '@/systems/inventory/ExplorerGear';
import { ExplorerAnimation } from './explorerAnimation';
import { createExplorerGeometry, EXPLORER_JOINTS as JOINT } from './explorerGeometry';
import { explorerMaterial } from './explorerMaterial';
import { playerState } from './playerState';

const shared = { material: explorerMaterial, castShadow: true, receiveShadow: true } as const;

/** The explorer's visible body, posed every frame from the player state. */
export function ExplorerModel() {
  const geometry = useDisposable(createExplorerGeometry);
  const animation = useMemo(() => new ExplorerAnimation(), []);

  const body = useRef<Group>(null!);
  const torso = useRef<Group>(null!);
  const head = useRef<Group>(null!);
  const leftThigh = useRef<Group>(null!);
  const rightThigh = useRef<Group>(null!);
  const leftShin = useRef<Group>(null!);
  const rightShin = useRef<Group>(null!);
  const leftArm = useRef<Group>(null!);
  const rightArm = useRef<Group>(null!);
  const leftForearm = useRef<Group>(null!);
  const rightForearm = useRef<Group>(null!);

  useFrame((_, delta) => {
    const pose = animation.update(playerState, Math.min(delta, 0.05));
    playerState.footfalls = animation.footfalls;
    body.current.position.y = JOINT.hipHeight + pose.bodyHeight;
    body.current.rotation.x = pose.recline;
    torso.current.rotation.set(pose.lean, pose.twist, 0);
    head.current.rotation.set(pose.headTilt, -pose.twist, 0);
    leftThigh.current.rotation.x = pose.leftThigh;
    rightThigh.current.rotation.x = pose.rightThigh;
    leftShin.current.rotation.x = pose.leftKnee;
    rightShin.current.rotation.x = pose.rightKnee;
    leftArm.current.rotation.set(pose.leftArm, 0, -pose.armSpread);
    rightArm.current.rotation.set(pose.rightArm, 0, pose.armSpread);
    leftForearm.current.rotation.x = pose.elbows;
    rightForearm.current.rotation.x = pose.elbows;
  }, FrameOrder.character);

  return (
    <group ref={body} position-y={JOINT.hipHeight}>
      <group ref={torso}>
        <mesh geometry={geometry.torso} {...shared} />
        <ExplorerGear />
        <group ref={head} position-y={JOINT.neckHeight}>
          <mesh geometry={geometry.head} {...shared} />
        </group>
        <group ref={leftArm} position={[-JOINT.shoulderSpread, JOINT.shoulderHeight, 0]}>
          <mesh geometry={geometry.upperArm} {...shared} />
          <group ref={leftForearm} position-y={-JOINT.elbowDrop}>
            <mesh geometry={geometry.forearm} {...shared} />
          </group>
        </group>
        <group ref={rightArm} position={[JOINT.shoulderSpread, JOINT.shoulderHeight, 0]}>
          <mesh geometry={geometry.upperArm} {...shared} />
          <group ref={rightForearm} position-y={-JOINT.elbowDrop}>
            <mesh geometry={geometry.forearm} {...shared} />
          </group>
        </group>
      </group>
      <group ref={leftThigh} position-x={-JOINT.hipSpread}>
        <mesh geometry={geometry.thigh} {...shared} />
        <group ref={leftShin} position-y={-JOINT.kneeDrop}>
          <mesh geometry={geometry.shin} {...shared} />
        </group>
      </group>
      <group ref={rightThigh} position-x={JOINT.hipSpread}>
        <mesh geometry={geometry.thigh} {...shared} />
        <group ref={rightShin} position-y={-JOINT.kneeDrop}>
          <mesh geometry={geometry.shin} {...shared} />
        </group>
      </group>
    </group>
  );
}
