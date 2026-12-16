import type { PlaceDefinition } from '@/systems/dimensions/place';
import { RedFrontier } from './RedFrontier';
import { PORTAL } from './terrain';
import { SOUNDSCAPE } from './soundscape';

const redFrontier: PlaceDefinition = { World: RedFrontier, portals: [PORTAL], soundscape: SOUNDSCAPE };

export default redFrontier;
