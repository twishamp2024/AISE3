import type { PlaceDefinition } from '@/systems/dimensions/place';
import { ForgottenRuins } from './ForgottenRuins';
import { PORTAL } from './terrain';

const forgottenRuins: PlaceDefinition = { World: ForgottenRuins, portals: [PORTAL] };

export default forgottenRuins;
