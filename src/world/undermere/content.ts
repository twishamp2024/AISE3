import { ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import { defineContent } from '@/systems/extensions/extension';
import { LIFTING_WHEEL, VOICES } from './sounds';

export default defineContent(({ displays, loops, voices }) => {
  displays.register({
    id: 'undermere',
    // The low moon over its lake, under a roof of rock
    emblem: () => [
      [new CylinderGeometry(0.28, 0.24, 0.06, 9), { at: [0, 0.03, 0] }],
      [new IcosahedronGeometry(0.11, 1), { at: [0, 0.27, 0] }],
      ...[-0.2, 0.02, 0.21].map((x, index): [ConeGeometry, { at: [number, number, number]; rotate: [number, number, number] }] => [
        new ConeGeometry(0.07, 0.16 + (index % 2) * -0.06, 5), { at: [x, 0.52, index * 0.05 - 0.05], rotate: [Math.PI, 0, 0] },
      ]),
      [new CylinderGeometry(0.3, 0.26, 0.05, 9), { at: [0, 0.6, 0] }],
    ],
  });
  loops.register(LIFTING_WHEEL);
  VOICES.forEach(voices.register);
});
