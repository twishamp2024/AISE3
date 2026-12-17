import type { PlaceDefinition } from '@/systems/dimensions/place';
import { ForgottenRuins } from './ForgottenRuins';
import { height, PORTAL } from './terrain';
import { SOUNDSCAPE } from './soundscape';

const forgottenRuins: PlaceDefinition = { World: ForgottenRuins, portals: [PORTAL], soundscape: SOUNDSCAPE, height };

export default forgottenRuins;
