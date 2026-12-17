import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'frozen-outpost', name: 'Frozen Outpost', version: '1.0.0' },
  activate: ({ places }) =>
    places.register({
      id: 'frozen-outpost',
      kind: 'dimension',
      order: 3,
      revision: 1,
      name: 'Frozen Outpost',
      description: 'A research cabin beside a lake that never thaws.',
      accent: '#8fdcff',
      load: () => import('./index'),
    }),
  content: () => import('./content'),
});
