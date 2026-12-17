import type { PlaceDefinition } from '@/systems/dimensions/place';
import { standingPose } from '@/systems/climbing/climber';
import { WELL_CLIMB } from '@/world/well/passage';
import { WATER } from './layout';
import { SOUNDSCAPE } from './soundscape';
import { height } from './terrain';
import { Undermere } from './Undermere';

const undermere: PlaceDefinition = {
  World: Undermere,
  // The rope is the only way in or out, so anyone who loses their place starts beside it.
  portals: [],
  start: standingPose(WELL_CLIMB, 'up'),
  waterLevel: WATER,
  soundscape: SOUNDSCAPE,
  height,
};

export default undermere;
