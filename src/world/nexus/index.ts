import type { PlaceDefinition } from '@/systems/dimensions/place';
import { NEXUS_PORTALS, NEXUS_START } from './layout';
import { Nexus } from './Nexus';

const nexus: PlaceDefinition = { World: Nexus, portals: NEXUS_PORTALS, start: NEXUS_START };

export default nexus;
