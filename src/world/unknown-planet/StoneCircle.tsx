import { useFrame } from '@react-three/fiber';
import { CuboidCollider, CylinderCollider } from '@react-three/rapier';
import { useRef, useState } from 'react';
import { BoxGeometry, OctahedronGeometry, type Group } from 'three';
import { paint, place, roughen, taperedBox } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { damp } from '@/lib/math';
import { playCue } from '@/systems/audio/soundEngine';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Interactable } from '@/systems/interaction/Interactable';
import { Blocks, type Block } from '@/world/shared/Blocks';
import { CIRCLE, TINES, type TinePlan } from './structuresLayout';

const SUNK = 0.5;

/** The lower part of a stone. Its loose tip hangs just above. */
const shaftHeight = (tall: number) => tall * 0.8;

function seamGeometry(tall: number, color: string) {
  const shaft = shaftHeight(tall);
  return place(paint(new BoxGeometry(0.1, shaft * 0.6, 0.08), color, 0), {
    at: [0, shaft * 0.52, 0.29],
    // Follows the face, which slopes back as it rises.
    rotate: [-Math.atan(0.15 / (shaft + SUNK)), 0, 0],
  });
}

interface TineProps {
  plan: TinePlan;
  id: string;
  awake: boolean;
  note: number;
  onTouch: () => void;
}

/** A standing stone that lights up when touched. */
function Tine({ plan: { at, yaw, tall, lean }, id, awake, note, onTouch }: TineProps) {
  const tip = useRef<Group>(null);
  const shaft = shaftHeight(tall);
  const body = useDisposable(() =>
    place(paint(roughen(taperedBox([1.15, 0.74], [0.66, 0.44], shaft + SUNK), 0.06, tall * 10), PALETTE.builder), {
      at: [0, -SUNK, 0],
    }),
  );
  const cap = useDisposable(() =>
    paint(roughen(taperedBox([0.62, 0.42], [0.2, 0.16], tall - shaft), 0.04, tall * 7), PALETTE.builderPearl),
  );
  const asleep = useDisposable(() => seamGeometry(tall, PALETTE.alienRock));
  const lit = useDisposable(() => seamGeometry(tall, PALETTE.alienGlow));

  useFrame(({ clock }, dt) => {
    if (!tip.current) return;
    const lift = awake ? 0.42 + Math.sin(clock.elapsedTime * 0.9 + tall * 5) * 0.07 : 0.12;
    tip.current.position.y = damp(tip.current.position.y, shaft + lift, 2.5, dt);
  });

  return (
    <Interactable
      id={id}
      prompt={awake ? 'Let the stone rest' : 'Touch the stone'}
      position={[at[0], 0, at[1]]}
      rotation={yaw}
      focusOffset={[0, 1.35, 0.35]}
      sound={awake ? note - 12 : note}
      onInteract={onTouch}
    >
      <group rotation-x={lean}>
        <mesh geometry={body} material={facetMaterial} castShadow receiveShadow />
        <mesh geometry={asleep} material={facetMaterial} visible={!awake} />
        <mesh geometry={lit} material={radiantMaterial} visible={awake} />
        <group ref={tip} position-y={shaft + 0.12}>
          <mesh geometry={cap} material={facetMaterial} castShadow />
        </group>
        <CuboidCollider
          args={[0.5, shaft / 2, 0.33]}
          position={[0, shaft / 2, 0]}
          collisionGroups={ColliderGroup.solid}
        />
      </group>
    </Interactable>
  );
}

const DAIS: Block[] = [
  { at: [0, -0.3, 0], size: [4.2, 0.42, 0], sides: 7, taper: 0.95, color: PALETTE.builderDeep },
  { at: [0, 0.1, 0], size: [3, 0.2, 0], sides: 7, taper: 0.94, color: PALETTE.builderPearl },
];

const shardGeometry = (color: string) =>
  place(paint(new OctahedronGeometry(0.17), color, 0.05), { scale: [0.7, 1.9, 0.7] });

/** One shard for each stone. They open out when every stone is awake. */
function Core({ awake }: { awake: readonly boolean[] }) {
  const group = useRef<Group>(null);
  const reach = useRef(0.5);
  const whole = awake.every(Boolean);
  const heart = useDisposable(() =>
    paint(roughen(new OctahedronGeometry(0.34, 1), 0.06, 9), PALETTE.builderPearl, 0.06),
  );
  const asleep = useDisposable(() => shardGeometry(PALETTE.builder));
  const lit = useDisposable(() => shardGeometry(PALETTE.alienGlow));

  useFrame(({ clock }, dt) => {
    if (!group.current) return;
    reach.current = damp(reach.current, whole ? 1.25 : 0.5, 1.6, dt);
    group.current.position.y = 1.95 + Math.sin(clock.elapsedTime * 0.7) * 0.08;
    group.current.rotation.y += dt * (whole ? 0.5 : 0.12);
    group.current.children.forEach((child, index) => {
      if (index === awake.length) return;
      const angle = (index / awake.length) * Math.PI * 2;
      const rise = whole ? Math.sin(clock.elapsedTime * 1.1 + index * 1.8) * 0.22 : 0;
      child.position.set(Math.cos(angle) * reach.current, rise, Math.sin(angle) * reach.current);
    });
  });

  return (
    <group ref={group} position-y={1.95}>
      {awake.map((isAwake, index) => (
        <mesh
          key={index}
          geometry={isAwake ? lit : asleep}
          material={isAwake ? radiantMaterial : facetMaterial}
        />
      ))}
      <mesh geometry={heart} material={facetMaterial} castShadow />
    </group>
  );
}

/** One note for each stone. Any order makes a tune. */
const NOTES = [62, 64, 66, 69, 71, 74, 76] as const;

/** Touch the stones in any order, or not at all. Nothing depends on it. */
export function StoneCircle() {
  const [awake, setAwake] = useState<readonly boolean[]>(() => TINES.map(() => false));
  const whole = awake.every(Boolean);
  const toggle = (touched: number) => {
    const next = awake.map((value, index) => (index === touched ? !value : value));
    if (next.every(Boolean)) playCue('bloom');
    setAwake(next);
  };

  return (
    <group position={[CIRCLE.x, CIRCLE.height, CIRCLE.z]}>
      {TINES.map((plan, index) => (
        <Tine
          key={index}
          plan={plan}
          id={`unknown-planet.stone-${index + 1}`}
          awake={awake[index]}
          note={NOTES[index]}
          onTouch={() => toggle(index)}
        />
      ))}
      <Blocks blocks={DAIS} />
      <Inspectable
        id="unknown-planet.core"
        prompt="Look at the floating shards"
        focusOffset={[0, 1.95, 0]}
        reach={3}
        bodyRadius={0.9}
        inspection={{
          title: whole ? 'The open core' : 'The floating core',
          text: whole
            ? [
                'All seven shards have drifted outwards, and they turn together like something breathing in its sleep.',
                'The air smells faintly of rain. It is hard to say what this is for. Perhaps it is only for this.',
              ]
            : [
                'Seven shards hang around a pale stone, with nothing holding them up. There are seven standing stones as well.',
                'The stones are worn smooth at about the height of a hand. Many hands, over a very long time.',
              ],
        }}
      >
        <Core awake={awake} />
        <CylinderCollider args={[0.9, 0.6]} position={[0, 1.2, 0]} collisionGroups={ColliderGroup.solid} />
      </Inspectable>
    </group>
  );
}
