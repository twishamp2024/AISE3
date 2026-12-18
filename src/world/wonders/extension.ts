import type { PlaceDefinition } from '@/systems/dimensions/place';
import { defineExtension } from '@/systems/extensions/extension';
import { WONDERS } from '@/world/iron-district/transport/destinations';

/** Each Wonder is its own download, fetched when the factory sets off for it. */
const SITES: Record<string, () => Promise<{ default: PlaceDefinition }>> = {
  'great-pyramid': () => import('./sites/greatPyramid'),
  'hanging-gardens': () => import('./sites/hangingGardens'),
  'statue-of-zeus': () => import('./sites/statueOfZeus'),
  'temple-of-artemis': () => import('./sites/templeOfArtemis'),
  mausoleum: () => import('./sites/mausoleum'),
  'colossus-of-rhodes': () => import('./sites/colossus'),
  'lighthouse-of-alexandria': () => import('./sites/lighthouse'),
  'great-wall': () => import('./sites/greatWall'),
  petra: () => import('./sites/petra'),
  'christ-the-redeemer': () => import('./sites/christTheRedeemer'),
  'machu-picchu': () => import('./sites/machuPicchu'),
  'chichen-itza': () => import('./sites/chichenItza'),
  colosseum: () => import('./sites/colosseum'),
  'taj-mahal': () => import('./sites/tajMahal'),
};

export default defineExtension({
  manifest: { id: 'wonders', name: 'The Seven Wonders', version: '1.0.0' },
  activate: ({ places }) =>
    WONDERS.forEach(({ place, name, where, note, code }) =>
      places.register({
        id: place,
        // Only the factory in the Iron District goes there.
        kind: 'site',
        order: 20 + code,
        name,
        description: `${where}. ${note}`,
        accent: code & 0b1000 ? '#f7c85c' : '#e2cfa2',
        load: SITES[place],
      }),
    ),
});
