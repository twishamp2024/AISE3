import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'nexus', name: 'The Nexus', version: '1.0.0' },
  activate: ({ places }) =>
    places.register({
      id: 'nexus',
      kind: 'hub',
      order: 0,
      name: 'The Nexus',
      description: 'A drifting platform where all five portals meet.',
      accent: '#8ff0dc',
      load: () => import('./index'),
    }),
  content: () => import('./content'),
});
