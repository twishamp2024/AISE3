import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useRef } from 'react';
import { BoxGeometry, type Group, type Mesh } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { lerp } from '@/lib/math';
import type { Opening } from '@/world/shared/walls';
import {
  BAY, BAYS, CONTROL_ROOM_WINDOW, HALL, LOADING_DOOR, SIDE_DOOR, SOUTH_WINDOWS, TOOTH, WEST_WINDOWS,
} from '../factoryLayout';
import { YARD_HEIGHT } from '../terrain';
import { closedAt, driveAt } from './drive';
import { drive, useFactoryStore } from './factoryStore';

const { width, depth, height, wall } = HALL;
const [EAST, SOUTH] = [width / 2, depth / 2];

/** How closed everything is this frame, shared by every part. */
const closedNow = () => closedAt(useFactoryStore.getState().phase, drive.elapsed);

/** A steel leaf that slides along the outside of the wall. Positions are the factory's own. */
interface Leaf {
  size: readonly [number, number, number];
  /** The middle of its base, when open and when shut. */
  open: readonly [number, number, number];
  shut: readonly [number, number, number];
}

const LOADING_LEAF = 2;
const LEAVES: readonly Leaf[] = [-1, 1].map((side): Leaf => ({
  size: [LOADING_LEAF, LOADING_DOOR.top - 0.05, 0.14],
  open: [side * 2.85, 0.06, SOUTH + 0.12],
  shut: [side * (LOADING_LEAF / 2), 0.06, SOUTH + 0.12],
}));
const SIDE_LEAF: Leaf = {
  size: [0.1, SIDE_DOOR.top - 0.02, SIDE_DOOR.to - SIDE_DOOR.from + 0.2],
  open: [EAST + 0.07, 0.02, SIDE_DOOR.from - 0.85],
  shut: [EAST + 0.07, 0.02, (SIDE_DOOR.from + SIDE_DOOR.to) / 2],
};

function leafGeometry({ size: [w, h, d] }: Leaf) {
  const along = w > d ? 'x' : 'z';
  const span = Math.max(w, d);
  const brace = along === 'x' ? new BoxGeometry(0.16, Math.hypot(span, h) * 0.92, 0.05) : new BoxGeometry(0.05, Math.hypot(span, h) * 0.92, 0.16);
  const lean = Math.atan2(span, h) * (along === 'x' ? 1 : -1);
  return merge([
    place(paint(new BoxGeometry(w, h, d), PALETTE.steel), { at: [0, h / 2, 0] }),
    place(paint(brace, PALETTE.steelDark), {
      at: [0, h / 2, 0], rotate: along === 'x' ? [0, 0, lean] : [lean, 0, 0],
    }),
    place(paint(along === 'x' ? new BoxGeometry(w, 0.14, d + 0.04) : new BoxGeometry(w + 0.04, 0.14, d), PALETTE.steelDark), {
      at: [0, h * 0.5, 0],
    }),
  ]);
}

/** In the world, since bodies move in world coordinates. */
const inWorld = ([x, y, z]: readonly [number, number, number]) => ({
  x: HALL.x + x, y: YARD_HEIGHT + y, z: HALL.z + z,
});

function SlidingLeaf({ leaf }: { leaf: Leaf }) {
  const body = useRef<RapierRigidBody>(null);
  const shape = useDisposable(() => leafGeometry(leaf));
  const last = useRef(-1);
  const [w, h, d] = leaf.size;

  useFrame(() => {
    const closed = closedNow();
    if (!body.current || closed === last.current) return;
    last.current = closed;
    const at: [number, number, number] = [0, 1, 2].map((axis) => lerp(leaf.open[axis], leaf.shut[axis], closed)) as never;
    body.current.setNextKinematicTranslation(inWorld(at));
  });

  const start = inWorld(leaf.open);
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[start.x, start.y, start.z]}>
      <mesh geometry={shape} material={facetMaterial} castShadow receiveShadow />
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} collisionGroups={ColliderGroup.solid} />
    </RigidBody>
  );
}

/** A window to roll a shutter down over, measured in the factory's own coordinates. */
interface Pane {
  /** The middle of the top edge. */
  top: readonly [number, number, number];
  width: number;
  drop: number;
  along: 'x' | 'z';
}

const SLATS = 7;

const wallPane = (opening: Opening, at: number, along: 'x' | 'z'): Pane => {
  const middle = (opening.from + opening.to) / 2;
  const top = opening.top + 0.04;
  return {
    top: along === 'x' ? [middle, top, at] : [at, top, middle],
    width: opening.to - opening.from + 0.16,
    drop: top - (opening.sill ?? 0) + 0.08,
    along,
  };
};

/** Each set of shutters hangs from one height, so it can roll down as one. */
const SETS: readonly (readonly Pane[])[] = [
  [
    ...SOUTH_WINDOWS.map((opening) => wallPane(opening, SOUTH - wall - 0.06, 'x')),
    ...WEST_WINDOWS.map((opening) => wallPane(opening, -EAST + wall + 0.06, 'z')),
  ],
  [wallPane(CONTROL_ROOM_WINDOW, EAST - wall - 0.06, 'z')],
  // Under the glazed side of each tooth of the roof
  Array.from({ length: BAYS }, (_, index): Pane => ({
    top: [-EAST + (index + 1) * BAY - 0.2, height + TOOTH - 0.05, 0],
    width: depth - 0.5,
    drop: TOOTH - 0.1,
    along: 'z',
  })),
];

function shutterGeometry(panes: readonly Pane[], topY: number) {
  return merge(
    panes.flatMap(({ top: [x, y, z], width: span, drop, along }) =>
      Array.from({ length: SLATS }, (_, slat) => {
        const tall = drop / SLATS;
        const size: [number, number, number] = along === 'x' ? [span, tall * 0.92, 0.05] : [0.05, tall * 0.92, span];
        return place(paint(new BoxGeometry(...size), slat % 2 ? PALETTE.steel : PALETTE.gateEdge, 0.02), {
          at: [x, y - topY - tall * (slat + 0.5), z],
        });
      }),
    ),
  );
}

/** Light from wherever the factory is going, leaking under each shutter. */
function leakGeometry(panes: readonly Pane[], topY: number) {
  return merge(
    panes.map(({ top: [x, y, z], width: span, drop, along }) =>
      place(paint(new BoxGeometry(...(along === 'x' ? [span, 0.05, 0.03] : [0.03, 0.05, span]) as [number, number, number]), PALETTE.rune), {
        at: [x, y - topY - drop, z],
      }),
    ),
  );
}

function RollerShutters({ panes }: { panes: readonly Pane[] }) {
  const topY = panes[0].top[1];
  const group = useRef<Group>(null);
  const leaks = useRef<Mesh>(null);
  const slats = useDisposable(() => shutterGeometry(panes, topY));
  const glow = useDisposable(() => leakGeometry(panes, topY));

  useFrame(({ clock }) => {
    const closed = closedNow();
    if (group.current) {
      group.current.scale.y = Math.max(0.02, closed);
      group.current.visible = closed > 0.01;
    }
    if (leaks.current) {
      const { phase } = useFactoryStore.getState();
      const shine = driveAt(phase, drive.elapsed, drive.changed);
      // A flicker, steadier the harder the factory drives.
      leaks.current.visible = shine > 0.05 && Math.sin(clock.elapsedTime * 23) > 0.6 - shine * 1.8;
    }
  });

  return (
    <group ref={group} position-y={topY}>
      <mesh geometry={slats} material={facetMaterial} receiveShadow />
      <mesh ref={leaks} geometry={glow} material={radiantMaterial} visible={false} />
    </group>
  );
}

/** Everything that closes when the factory sets off. Rendered outside the factory's own group. */
export function Shutters() {
  return (
    <>
      {LEAVES.map((leaf, index) => (
        <SlidingLeaf key={index} leaf={leaf} />
      ))}
      <SlidingLeaf leaf={SIDE_LEAF} />
      <group position={[HALL.x, YARD_HEIGHT, HALL.z]}>
        {SETS.map((panes, index) => (
          <RollerShutters key={index} panes={panes} />
        ))}
      </group>
    </>
  );
}
