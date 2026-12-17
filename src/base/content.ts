import { COMMON_LOOPS } from '@/systems/audio/loops';
import { COMMON_VOICES } from '@/systems/audio/voices';
import { defineContent } from '@/systems/extensions/extension';

/** How loud each is when played by itself. The rest use the usual level. */
const LEVELS: Record<string, number> = { page: 0.18, shutter: 0.2, hologram: 0.1, door: 0.2, spark: 0.22, hush: 0.3 };

export default defineContent(({ voices, loops }) => {
  for (const [id, play] of Object.entries(COMMON_VOICES)) voices.register({ id, play, level: LEVELS[id] });
  for (const [id, make] of Object.entries(COMMON_LOOPS)) loops.register({ id, make });
});
