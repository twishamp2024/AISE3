import { swells } from '@/systems/audio/loops';
import type { LoopRegistration } from '@/systems/audio/sounds';

/** The crystal in the middle, humming to itself. */
export const HEART: LoopRegistration = {
  id: 'heart',
  make: (rate) => swells(rate, 8, [69, 76, 81, 83, 88], (index) => 0.2 / (1 + index * 0.5)),
};
