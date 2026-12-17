import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'glade', name: 'The Glade', version: '1.0.0' },
  activate: ({ places }) =>
    places.register({
      id: 'glade',
      kind: 'test',
      order: 6,
      name: 'The Glade',
      description: 'The prototype island, kept for testing.',
      accent: '#f7c46c',
      load: () => import('./index'),
    }),
  content: () => import('./content'),
});
