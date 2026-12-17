import type { ContentContext } from '@/systems/extensions/extension';

/**
 * What a mod can ask for. A player sees `title` and `detail` before agreeing.
 * A mod that asks for nothing can do nothing.
 */
export const PERMISSIONS = {
  worlds: { title: 'Add worlds', detail: 'New places that portals can take you to.' },
  additions: { title: 'Add things to other worlds', detail: 'New things to look at and find in worlds that are already there.' },
  items: { title: 'Add things for your bag', detail: 'Things to find, carry and use.' },
  sounds: { title: 'Add sounds', detail: 'Sounds for its own worlds and things.' },
  script: {
    title: 'React to what you do',
    detail: 'It runs a small program that is told where you go and what you find. The program cannot reach your saves or the internet.',
  },
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const PERMISSION_NAMES = Object.keys(PERMISSIONS) as Permission[];

/** The part of the extension context that a mod's content can reach. */
export type ModContext = Pick<ContentContext, 'id' | 'places' | 'items' | 'displays' | 'additions' | 'voices' | 'loops'>;

const NEEDS = {
  places: 'worlds', displays: 'worlds', additions: 'additions', items: 'items', voices: 'sounds', loops: 'sounds',
} as const satisfies Record<Exclude<keyof ModContext, 'id'>, Permission>;

interface Registers<T> {
  register: (value: T) => void;
}

/** The full id of something that belongs to a mod. No official id has a colon. */
export const modded = (mod: string, name: string) => `${mod}:${name}`;

function gate<T extends { id: string }>(
  mod: string, granted: readonly Permission[], kind: keyof typeof NEEDS, to: Registers<T>,
): Registers<T> {
  return {
    register: (value) => {
      const needed = NEEDS[kind];
      if (!granted.includes(needed)) throw new Error(`It needs the "${needed}" permission, which it was not given.`);
      if (!value.id.startsWith(modded(mod, ''))) throw new Error(`"${value.id}" does not begin with the mod's own id.`);
      to.register(value);
    },
  };
}

/**
 * The only way a mod's content reaches the game. Checking a mod's files should
 * already have caught anything this refuses. It is here in case that is wrong.
 */
export function limitPlaces({ id, places }: Pick<ContentContext, 'id' | 'places'>, granted: readonly Permission[]) {
  return gate(id, granted, 'places', places);
}

/** The same for everything a mod can register. */
export function limitContext(context: ContentContext, granted: readonly Permission[]): ModContext {
  const limit = <T extends { id: string }>(kind: keyof typeof NEEDS, to: Registers<T>) => gate(context.id, granted, kind, to);
  return {
    id: context.id,
    places: limitPlaces(context, granted),
    displays: limit('displays', context.displays),
    additions: limit('additions', context.additions),
    items: limit('items', context.items),
    voices: limit('voices', context.voices),
    loops: limit('loops', context.loops),
  };
}
