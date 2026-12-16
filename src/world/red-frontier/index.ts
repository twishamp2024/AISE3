import type { PlaceDefinition } from '@/systems/dimensions/place';
import { RedFrontier } from './RedFrontier';
import { PORTAL } from './terrain';

const redFrontier: PlaceDefinition = { World: RedFrontier, portals: [PORTAL] };

export default redFrontier;
