import type { PlaceDefinition } from '@/systems/dimensions/place';
import { FrozenOutpost } from './FrozenOutpost';
import { PORTAL } from './terrain';

const frozenOutpost: PlaceDefinition = { World: FrozenOutpost, portals: [PORTAL] };

export default frozenOutpost;
