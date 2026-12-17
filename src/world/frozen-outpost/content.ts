import { ConeGeometry } from 'three';
import { PALETTE } from '@/art/palette';
import { defineContent } from '@/systems/extensions/extension';
import { emblemBox } from '@/systems/portals/emblems';
import { SCARF } from './scarf';
import { Keepsakes } from './Keepsakes';
import { VOICES } from './sounds';

export default defineContent(({ displays, items, voices }) => {
  displays.register({
    id: 'frozen-outpost',
    emblem: () => [
      [new ConeGeometry(0.24, 0.46, 6), { at: [-0.12, 0.23, -0.06] }],
      [new ConeGeometry(0.15, 0.28, 6), { at: [0.08, 0.14, -0.1] }],
      [emblemBox(0.24, 0.12, 0.18), { at: [0.16, 0, 0.1] }],
      [emblemBox(0.28, 0.1, 0.22, 0.3), { at: [0.16, 0.12, 0.1] }],
    ],
    nexus: {
      ground: [PALETTE.snowField, PALETTE.snowBlue],
      sky: { radius: 33, light: PALETTE.snowField, shade: PALETTE.snowShade, ring: PALETTE.iceLight },
      Keepsakes,
    },
  });
  items.register(SCARF);
  VOICES.forEach(voices.register);
});
