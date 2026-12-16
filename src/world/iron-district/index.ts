import type { PlaceDefinition } from '@/systems/dimensions/place';
import { IronDistrict } from './IronDistrict';
import { PORTAL } from './terrain';
import { SOUNDSCAPE } from './soundscape';

const ironDistrict: PlaceDefinition = { World: IronDistrict, portals: [PORTAL], soundscape: SOUNDSCAPE };

export default ironDistrict;
