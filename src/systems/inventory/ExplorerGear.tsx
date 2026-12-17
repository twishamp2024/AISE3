import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { PALETTE } from '@/art/palette';
import { FrameOrder } from '@/config/frameOrder';
import { damp } from '@/lib/math';
import { playerState } from '@/systems/player/playerState';
import { useBagStore } from './bagStore';
import { itemHas, items, type WornMotion } from './equipment';

const LAMPLIGHT = { intensity: 8, distance: 14 };

/** Whatever is in use, worn where it belongs. */
export function ExplorerGear() {
  const inUse = useBagStore((state) => state.inUse);
  const motion = useMemo<WornMotion>(() => ({ speed: 0, fall: 0 }), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    motion.speed = damp(motion.speed, playerState.speed, 5, dt);
    motion.fall = damp(motion.fall, playerState.grounded ? 0 : -playerState.verticalSpeed, 5, dt);
  }, FrameOrder.character);

  const lit = inUse.some((id) => itemHas(id, 'light'));
  return (
    <>
      {inUse.map((id) => {
        const Worn = items.has(id) && items.get(id).Worn;
        return Worn && <Worn key={id} motion={motion} />;
      })}
      {/* Always present: adding or removing lights would recompile shaders. */}
      <pointLight
        color={PALETTE.ember}
        intensity={lit ? LAMPLIGHT.intensity : 0}
        distance={LAMPLIGHT.distance}
        // Ahead of the explorer, so that it falls on the world more than on them
        position={[-0.35, 1.1, -1.15]}
      />
    </>
  );
}
