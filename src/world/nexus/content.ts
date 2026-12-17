import { ConeGeometry, CylinderGeometry, OctahedronGeometry } from 'three';
import { defineContent } from '@/systems/extensions/extension';
import { HEART } from './sounds';

export default defineContent(({ displays, loops }) => {
  displays.register({
    id: 'nexus',
    emblem: () => [
      [new CylinderGeometry(0.28, 0.2, 0.06, 5), { at: [0, 0.16, 0] }],
      [new ConeGeometry(0.2, 0.22, 5), { at: [0, 0.03, 0], rotate: [Math.PI, 0, 0] }],
      [new OctahedronGeometry(0.1).scale(1, 1.6, 1), { at: [0, 0.4, 0] }],
    ],
  });
  loops.register(HEART);
});
