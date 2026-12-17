import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'iron-district', name: 'Iron District', version: '1.0.0' },
  activate: ({ places }) =>
    places.register({
      id: 'iron-district',
      kind: 'dimension',
      order: 4,
      revision: 1,
      name: 'Iron District',
      description: 'A silent factory, and rails that lead nowhere now.',
      accent: '#ffcb5c',
      load: () => import('./index'),
    }),
  content: () => import('./content'),
});
