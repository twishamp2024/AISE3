import { Houses } from './Houses';
import { TOWN } from './settlementLayout';
import { Square } from './Square';
import { WindPump } from './WindPump';

/** Left in good order by people who meant somebody else to find it. */
export function Settlement() {
  return (
    <group position={[TOWN.x, TOWN.y, TOWN.z]}>
      <Houses />
      <Square />
      <WindPump position={[7.6, 0, -6]} />
    </group>
  );
}
