import type { PlaceDefinition } from '@/systems/dimensions/place';
import { RedFrontier } from './RedFrontier';
import { height, PORTAL } from './terrain';
import { SOUNDSCAPE } from './soundscape';

const redFrontier: PlaceDefinition = { World: RedFrontier, portals: [PORTAL], soundscape: SOUNDSCAPE, height };

export default redFrontier;
