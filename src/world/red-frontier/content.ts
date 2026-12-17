import { ConeGeometry, CylinderGeometry } from 'three';
import { PALETTE } from '@/art/palette';
import { defineContent } from '@/systems/extensions/extension';
import { emblemBox } from '@/systems/portals/emblems';
import { BELLS } from './bells';
import { Keepsakes } from './Keepsakes';
import { WIND_PUMP, VOICES } from './sounds';

export default defineContent(({ displays, items, loops, voices }) => {
  displays.register({
    id: 'red-frontier',
    emblem: () => [
      [new CylinderGeometry(0.1, 0.2, 0.28, 7), { at: [-0.16, 0.14, 0] }],
      [new CylinderGeometry(0.08, 0.11, 0.16, 7), { at: [0.2, 0.08, -0.06] }],
      [emblemBox(0.03, 0.36, 0.03), { at: [0.1, 0, 0.1] }],
      [emblemBox(0.03, 0.36, 0.03), { at: [0.24, 0, 0.1] }],
      [emblemBox(0.24, 0.1, 0.18), { at: [0.17, 0.36, 0.1] }],
      [new ConeGeometry(0.19, 0.1, 4), { at: [0.17, 0.51, 0.1], rotate: [0, Math.PI / 4, 0] }],
    ],
    nexus: {
      ground: [PALETTE.rust, PALETTE.rustLight],
      sky: { radius: 30, light: PALETTE.rustLight, shade: PALETTE.rustDeep },
      Keepsakes,
    },
  });
  items.register(BELLS);
  loops.register(WIND_PUMP);
  VOICES.forEach(voices.register);
});
