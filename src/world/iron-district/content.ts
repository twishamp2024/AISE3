import { CylinderGeometry } from 'three';
import { PALETTE } from '@/art/palette';
import { defineContent } from '@/systems/extensions/extension';
import { emblemBox } from '@/systems/portals/emblems';
import { COMPASS } from './compass';
import { Keepsakes } from './Keepsakes';
import { ENGINE, VOICES } from './sounds';

export default defineContent(({ displays, items, loops, voices }) => {
  displays.register({
    id: 'iron-district',
    emblem: () => [
      [emblemBox(0.4, 0.2, 0.28), { at: [-0.06, 0, 0] }],
      [emblemBox(0.13, 0.1, 0.28, 0.3), { at: [-0.19, 0.2, 0] }],
      [emblemBox(0.13, 0.1, 0.28, 0.3), { at: [-0.06, 0.2, 0] }],
      [emblemBox(0.13, 0.1, 0.28, 0.3), { at: [0.07, 0.2, 0] }],
      [new CylinderGeometry(0.035, 0.05, 0.5, 7), { at: [0.22, 0.25, 0] }],
    ],
    nexus: {
      ground: [PALETTE.yard, PALETTE.yardDark],
      sky: { radius: 26, light: PALETTE.smogHorizon, shade: PALETTE.brickDark },
      Keepsakes,
    },
  });
  items.register(COMPASS);
  loops.register(ENGINE);
  VOICES.forEach(voices.register);
});
