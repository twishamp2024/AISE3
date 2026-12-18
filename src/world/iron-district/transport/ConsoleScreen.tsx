import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BoxGeometry, type Group, type Mesh } from 'three';
import { merge, paint, place } from '@/art/geometry';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { damp } from '@/lib/math';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { vehicleState } from '@/systems/vehicles/vehicleStore';
import { CONTROL_ROOM } from '../factoryLayout';
import { ConsolePanel } from './ConsolePanel';
import { BITS } from './destinations';
import { useFactoryStore } from './factoryStore';

const SCREEN = { width: 1.2, height: 0.62 };
/** Left to right, with a gap after the MCB. */
const BIT_X = [-0.42, -0.1, 0.13, 0.36] as const;
const LAMP = 0.17;

/** Facing north, towards whoever sits on the stool. */
const FRONT = -0.045;

const showing = () =>
  useInteractionStore.getState().controls === ConsolePanel || useFactoryStore.getState().phase !== 'idle';

/**
 * A screen that rises out of the console while it is in use. Four lamps show
 * the code, and a bar shows how far a journey has come.
 */
export function ConsoleScreen() {
  const rise = useRef<Group>(null);
  const lit = useRef<(Mesh | null)[]>([]);
  const cursor = useRef<Mesh>(null);
  const bar = useRef<Mesh>(null);
  const amount = useRef(0);

  const frame = useDisposable(() =>
    merge([
      paint(new BoxGeometry(SCREEN.width + 0.1, SCREEN.height + 0.1, 0.07), PALETTE.steelDark),
      place(paint(new BoxGeometry(0.08, 0.5, 0.08), PALETTE.steel), { at: [0, -SCREEN.height / 2 - 0.25, 0.02] }),
      // The divider between the MCB and the rest of the code
      place(paint(new BoxGeometry(0.02, LAMP * 1.4, 0.01), PALETTE.gateEdge), { at: [-0.26, 0.04, FRONT - 0.01] }),
    ]),
  );
  const glass = useDisposable(() => place(paint(new BoxGeometry(SCREEN.width, SCREEN.height, 0.01), PALETTE.hologramGlass, 0), { at: [0, 0, FRONT] }));
  const dark = useDisposable(() =>
    merge(BIT_X.map((x) => place(paint(new BoxGeometry(LAMP, LAMP * 1.2, 0.012), PALETTE.gateShade), { at: [x, 0.04, FRONT - 0.006] }))),
  );
  const lamp = useDisposable(() => paint(new BoxGeometry(LAMP, LAMP * 1.2, 0.012), PALETTE.rune, 0));
  const line = useDisposable(() => paint(new BoxGeometry(LAMP, 0.025, 0.012), PALETTE.petalGold, 0));
  const track = useDisposable(() => place(paint(new BoxGeometry(SCREEN.width - 0.2, 0.03, 0.01), PALETTE.gate, 0), { at: [0, -0.2, FRONT - 0.004] }));
  const fill = useDisposable(() => place(paint(new BoxGeometry(1, 0.03, 0.012), PALETTE.petalGold, 0), { at: [0.5, 0, 0] }));

  useFrame(({ clock }, delta) => {
    amount.current = damp(amount.current, showing() ? 1 : 0, 7, Math.min(delta, 0.05));
    if (!rise.current) return;
    const shown = amount.current;
    rise.current.visible = shown > 0.01;
    rise.current.scale.setScalar(Math.max(0.01, shown));
    rise.current.position.y = shown * 0.55 + Math.sin(clock.elapsedTime * 1.4) * 0.012;

    const { code, bit, phase } = useFactoryStore.getState();
    for (let index = 0; index < BITS; index++) {
      const mesh = lit.current[index];
      if (mesh) mesh.visible = ((code >> (BITS - 1 - index)) & 1) === 1;
    }
    if (cursor.current) {
      cursor.current.position.x = BIT_X[bit];
      cursor.current.visible = phase === 'idle' && Math.sin(clock.elapsedTime * 6) > -0.3;
    }
    if (bar.current) {
      bar.current.visible = phase !== 'idle';
      bar.current.scale.x = Math.max(0.001, (SCREEN.width - 0.2) * vehicleState.progress);
    }
  });

  return (
    <group position={[9.4, CONTROL_ROOM.floor + 0.95, -2.25]}>
      <group ref={rise} visible={false}>
        <mesh geometry={frame} material={facetMaterial} castShadow />
        <mesh geometry={glass} material={radiantMaterial} />
        <mesh geometry={dark} material={facetMaterial} />
        {BIT_X.map((x, index) => (
          <mesh
            key={index}
            ref={(mesh) => void (lit.current[index] = mesh)}
            geometry={lamp}
            material={radiantMaterial}
            position={[x, 0.04, FRONT - 0.012]}
          />
        ))}
        <mesh ref={cursor} geometry={line} material={radiantMaterial} position={[BIT_X[0], -0.1, FRONT - 0.012]} />
        <mesh geometry={track} material={radiantMaterial} />
        <mesh ref={bar} geometry={fill} material={radiantMaterial} position={[-(SCREEN.width - 0.2) / 2, -0.2, FRONT - 0.012]} />
      </group>
    </group>
  );
}
