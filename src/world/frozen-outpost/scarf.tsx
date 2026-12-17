import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { TorusGeometry, type Mesh } from 'three';
import { merge, paint, place, taperedBox } from '@/art/geometry';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { FrameOrder } from '@/config/frameOrder';
import type { GearGeometry, ItemRegistration, WornMotion } from '@/systems/inventory/equipment';
import { wornMesh } from '@/systems/inventory/WornGear';

const flat: [number, number, number] = [Math.PI / 2, 0, 0];

const WOOL = [PALETTE.canvasShade, PALETTE.snowField] as const;

/** Wound twice, so it sits over the collar the explorer already has. */
const scarfLoop = () =>
  merge([
    place(
      paint(new TorusGeometry(0.17, 0.06, 5, 10), ({ center }) =>
        WOOL[Math.floor(((Math.atan2(center.y, center.x) + Math.PI) / (Math.PI * 2)) * 10) % 2],
      ),
      { rotate: flat },
    ),
    place(
      paint(new TorusGeometry(0.155, 0.055, 5, 10), ({ center }) =>
        WOOL[(Math.floor(((Math.atan2(center.y, center.x) + Math.PI) / (Math.PI * 2)) * 10) + 1) % 2],
      ),
      { at: [0, 0.07, 0], rotate: [Math.PI / 2 + 0.08, 0, 0.3] },
    ),
  ]);

/** One loose end, hanging down from its origin. */
const scarfTail = (stripes: number) =>
  merge([
    ...Array.from({ length: stripes }, (_, index) =>
      place(paint(taperedBox([0.13, 0.028], [0.125, 0.03], 0.1), WOOL[index % 2]), { at: [0, -0.1 * (index + 1), 0] }),
    ),
    ...[-0.04, 0, 0.04].map((x) =>
      place(paint(taperedBox([0.02, 0.014], [0.026, 0.02], 0.06), WOOL[1]), { at: [x, -0.1 * stripes - 0.055, 0] }),
    ),
  ]);

const scarf = (): GearGeometry => ({
  solid: merge([scarfLoop(), place(scarfTail(4), { at: [0.06, 0.02, 0.215], rotate: [0.05, 0, 0.06] })]),
});

function WornScarf({ motion }: { motion: WornMotion }) {
  const loop = useDisposable(scarfLoop);
  const tail = useDisposable(() => scarfTail(7));
  const shortTail = useDisposable(() => scarfTail(5));
  const tails = useRef<(Mesh | null)[]>([]);
  // The ends trail behind with speed, and lift on the way down.
  useFrame(({ clock }) => {
    const { speed, fall } = motion;
    const time = clock.elapsedTime;
    tails.current.forEach((mesh, index) => {
      if (!mesh) return;
      const flutter = Math.sin(time * (3.2 + index) + index) * (0.04 + speed * 0.025);
      mesh.rotation.x = Math.max(-2.4, -0.3 - speed * 0.16 - Math.max(0, fall) * 0.22 + flutter);
      mesh.rotation.z = (index ? -0.16 : 0.14) + flutter * 0.6;
    });
  }, FrameOrder.character);
  return (
    <group position={[0, 0.49, 0]}>
      <mesh geometry={loop} {...wornMesh} />
      <mesh ref={(mesh) => void (tails.current[0] = mesh)} geometry={tail} position={[0.1, 0.03, 0.2]} {...wornMesh} />
      <mesh ref={(mesh) => void (tails.current[1] = mesh)} geometry={shortTail} position={[-0.07, 0.03, 0.21]} {...wornMesh} />
    </group>
  );
}

export const SCARF: ItemRegistration = {
  id: 'scarf',
  name: 'Long scarf',
  does: 'Keeps you warm. It does nothing else.',
  prompt: 'Try on the scarf',
  text: [
    'Red and white wool, and far too long for anybody. Whoever knitted it was enjoying themselves.',
    'A paper label is pinned to one end: “Spare. Please take.”',
  ],
  model: scarf,
  Worn: WornScarf,
};
