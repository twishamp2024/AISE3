import type { PlaceDefinition } from '@/systems/dimensions/place';
import { IronDistrict } from './IronDistrict';
import { PORTAL } from './terrain';

const ironDistrict: PlaceDefinition = { World: IronDistrict, portals: [PORTAL] };

export default ironDistrict;
