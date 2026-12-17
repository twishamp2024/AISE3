import type { PlaceDefinition } from '@/systems/dimensions/place';
import { NEXUS_PORTALS, NEXUS_START } from './layout';
import { Nexus } from './Nexus';
import { SOUNDSCAPE } from './soundscape';

const nexus: PlaceDefinition = {
  World: Nexus, portals: NEXUS_PORTALS, start: NEXUS_START, soundscape: SOUNDSCAPE, height: () => 0,
};

export default nexus;
