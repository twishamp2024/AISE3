import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'red-frontier', name: 'Red Frontier', version: '1.0.0' },
  activate: ({ places }) =>
    places.register({
      id: 'red-frontier',
      kind: 'dimension',
      order: 2,
      revision: 1,
      name: 'Red Frontier',
      description: 'Warm dust, tall mesas and an empty watchtower.',
      accent: '#ff8d5f',
      load: () => import('./index'),
    }),
  content: () => import('./content'),
});
