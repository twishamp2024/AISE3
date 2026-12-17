import { itemHas } from '@/systems/inventory/equipment';
import { useBagStore } from '@/systems/inventory/bagStore';
import { compassDial } from '@/systems/inventory/compassDial';

/** A brass dial in the corner, shown while the gate compass is in use. */
export function Compass() {
  const inUse = useBagStore((state) => state.inUse.some((id) => itemHas(id, 'compass')));
  if (!inUse) return null;
  return (
    <svg className="compass" viewBox="-50 -50 100 100" aria-hidden="true">
      <path className="compass-rim" d="M0-48 34-34 48 0 34 34 0 48-34 34-48 0-34-34Z" />
      <path className="compass-face" d="M0-39 28-28 39 0 28 28 0 39-28 28-39 0-28-28Z" />
      <g ref={(needle) => void (compassDial.needle = needle)}>
        <path className="compass-tail" d="M-6 0 0 28 6 0Z" />
        <path className="compass-point" d="M-7 0 0-33 7 0Z" />
      </g>
    </svg>
  );
}
