import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'unknown-planet', name: 'Unknown Planet', version: '1.0.0' },
  activate: ({ places }) =>
    places.register({
      id: 'unknown-planet',
      kind: 'dimension',
      order: 5,
      revision: 1,
      name: 'Unknown Planet',
      description: 'Strange plants under two moons, and one abandoned landing pod.',
      accent: '#d08bff',
      load: () => import('./index'),
    }),
  content: () => import('./content'),
});
