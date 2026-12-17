import { IcosahedronGeometry, RingGeometry } from 'three';
import { PALETTE } from '@/art/palette';
import { defineContent } from '@/systems/extensions/extension';
import { SEED } from './seed';
import { Keepsakes } from './Keepsakes';
import { VOICES } from './sounds';

export default defineContent(({ displays, items, voices }) => {
  displays.register({
    id: 'unknown-planet',
    emblem: () => [
      [new IcosahedronGeometry(0.17, 1), { at: [0, 0.27, 0] }],
      [new RingGeometry(0.22, 0.32, 14), { at: [0, 0.27, 0], rotate: [1.15, 0.25, 0] }],
      [new RingGeometry(0.22, 0.32, 14), { at: [0, 0.27, 0], rotate: [1.15 + Math.PI, -0.25, 0] }],
    ],
    nexus: {
      ground: [PALETTE.alienSoil, PALETTE.alienSoilLight],
      sky: { radius: 36, light: PALETTE.alienCapLight, shade: PALETTE.alienSoil, ring: PALETTE.alienGlow },
      Keepsakes,
    },
  });
  items.register(SEED);
  VOICES.forEach(voices.register);
});
