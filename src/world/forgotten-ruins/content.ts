import { CylinderGeometry } from 'three';
import { PALETTE } from '@/art/palette';
import { defineContent } from '@/systems/extensions/extension';
import { emblemBox } from '@/systems/portals/emblems';
import { LAMP } from './lamp';
import { Keepsakes } from './Keepsakes';

export default defineContent(({ displays, items }) => {
  displays.register({
    id: 'forgotten-ruins',
    emblem: () => [
      [emblemBox(0.56, 0.06, 0.4)],
      [emblemBox(0.48, 0.06, 0.32), { at: [0, 0.06, 0] }],
      [new CylinderGeometry(0.035, 0.04, 0.26, 6), { at: [-0.18, 0.25, 0] }],
      [new CylinderGeometry(0.035, 0.04, 0.26, 6), { at: [0, 0.25, 0] }],
      [new CylinderGeometry(0.035, 0.04, 0.16, 6), { at: [0.18, 0.2, 0] }],
      [emblemBox(0.32, 0.07, 0.16), { at: [-0.09, 0.38, 0] }],
    ],
    nexus: {
      ground: [PALETTE.jungle, PALETTE.jungleLight],
      sky: { radius: 34, light: PALETTE.jungleLight, shade: PALETTE.jungleDeep },
      Keepsakes,
    },
  });
  items.register(LAMP);
});
