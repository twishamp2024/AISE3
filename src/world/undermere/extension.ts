import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'undermere', name: 'Undermere', version: '1.0.0' },
  activate: ({ places }) =>
    places.register({
      id: 'undermere',
      // Only the well in Red Frontier leads here.
      kind: 'beneath',
      order: 5.5,
      name: 'Undermere',
      description: 'A lamplit lake under the desert, and the neighbours who keep it.',
      accent: '#8ff5e2',
      load: () => import('./index'),
    }),
  content: () => import('./content'),
});
