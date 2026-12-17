import { ConeGeometry } from 'three';
import { defineContent } from '@/systems/extensions/extension';

export default defineContent(({ displays }) => {
  displays.register({
    id: 'glade',
    emblem: () => [[new ConeGeometry(0.2, 0.5, 7), { at: [0, 0.25, 0] }]],
  });
});
