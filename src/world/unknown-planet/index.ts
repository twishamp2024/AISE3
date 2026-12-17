import type { PlaceDefinition } from '@/systems/dimensions/place';
import { UnknownPlanet } from './UnknownPlanet';
import { height, PORTAL } from './terrain';
import { SOUNDSCAPE } from './soundscape';

const unknownPlanet: PlaceDefinition = { World: UnknownPlanet, portals: [PORTAL], soundscape: SOUNDSCAPE, height };

export default unknownPlanet;
