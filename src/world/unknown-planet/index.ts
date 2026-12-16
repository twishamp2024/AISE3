import type { PlaceDefinition } from '@/systems/dimensions/place';
import { UnknownPlanet } from './UnknownPlanet';
import { PORTAL } from './terrain';

const unknownPlanet: PlaceDefinition = { World: UnknownPlanet, portals: [PORTAL] };

export default unknownPlanet;
