import type { PlaceDefinition } from '@/systems/dimensions/place';
import { Glade } from './Glade';
import { WATER_LEVEL } from './layout';
import { SPAWN } from './spawn';
import { SOUNDSCAPE } from './soundscape';

const glade: PlaceDefinition = {
  World: Glade,
  portals: [],
  start: SPAWN,
  waterLevel: WATER_LEVEL,
  soundscape: SOUNDSCAPE,
};

export default glade;
