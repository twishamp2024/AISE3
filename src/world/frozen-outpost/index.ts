import type { PlaceDefinition } from '@/systems/dimensions/place';
import { FrozenOutpost } from './FrozenOutpost';
import { height, PORTAL } from './terrain';
import { SOUNDSCAPE } from './soundscape';

const frozenOutpost: PlaceDefinition = { World: FrozenOutpost, portals: [PORTAL], soundscape: SOUNDSCAPE, height };

export default frozenOutpost;
