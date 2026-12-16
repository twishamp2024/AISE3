import { useEffect, useRef } from 'react';
import { Vector3, type Group } from 'three';
import type { LoopName } from './loops';
import { soundSources, type SoundSourceState } from './soundSources';

interface SoundSourceProps {
  loop: LoopName;
  active?: boolean;
  position?: readonly [number, number, number];
  level?: number;
  reach?: number;
  ease?: number;
  windsUp?: boolean;
}

/** Put this inside any object to give it a steady sound. */
export function SoundSource({
  loop, active = true, position = [0, 0, 0], level = 0.3, reach = 14, ease = 0.6, windsUp = false,
}: SoundSourceProps) {
  const group = useRef<Group>(null);
  const source = useRef<SoundSourceState | null>(null);

  useEffect(() => {
    if (!group.current) return;
    const placed: SoundSourceState = {
      loop, level, reach, ease, windsUp, active: false, position: group.current.getWorldPosition(new Vector3()),
    };
    source.current = placed;
    soundSources.add(placed);
    return () => {
      soundSources.delete(placed);
    };
  }, [loop, level, reach, ease, windsUp]);

  useEffect(() => {
    if (source.current) source.current.active = active;
  });

  return <group ref={group} position={position as [number, number, number]} />;
}
