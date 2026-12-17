import { RING_WORLDS } from '@/systems/dimensions/catalogue';
import { displays } from '@/systems/portals/displays';
import { NEXUS_PORTALS } from './layout';

/** A few things from each world, standing either side of its portal. */
export function Keepsakes() {
  return RING_WORLDS.map((id, index) => {
    const Pieces = displays.has(id) && displays.get(id).nexus?.Keepsakes;
    const { position, rotation } = NEXUS_PORTALS[index];
    return (
      Pieces && (
        <group key={id} position={position as [number, number, number]} rotation-y={rotation}>
          <Pieces />
        </group>
      )
    );
  });
}
