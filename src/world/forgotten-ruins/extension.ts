import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'forgotten-ruins', name: 'Forgotten Ruins', version: '1.0.0' },
  activate: ({ places }) =>
    places.register({
      id: 'forgotten-ruins',
      kind: 'dimension',
      order: 1,
      name: 'Forgotten Ruins',
      description: 'A temple the jungle has been slowly taking back.',
      accent: '#9be06f',
      load: () => import('./index'),
    }),
  content: () => import('./content'),
});
