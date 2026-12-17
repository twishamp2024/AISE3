import type { PlaceDefinition } from '@/systems/dimensions/place';
import { IronDistrict } from './IronDistrict';
import { height, PORTAL } from './terrain';
import { SOUNDSCAPE } from './soundscape';

const ironDistrict: PlaceDefinition = { World: IronDistrict, portals: [PORTAL], soundscape: SOUNDSCAPE, height };

export default ironDistrict;
