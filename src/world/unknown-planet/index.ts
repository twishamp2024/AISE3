import type { PlaceDefinition } from '@/systems/dimensions/place';
import { UnknownPlanet } from './UnknownPlanet';
import { PORTAL } from './terrain';
import { SOUNDSCAPE } from './soundscape';

const unknownPlanet: PlaceDefinition = { World: UnknownPlanet, portals: [PORTAL], soundscape: SOUNDSCAPE };

export default unknownPlanet;
