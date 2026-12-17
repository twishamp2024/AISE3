import { places, type PlaceRegistration } from '@/systems/dimensions/catalogue';
import { gameEvents, type GameEventHandler, type GameEventName } from './events';
import type { Scope } from './scope';

export interface ExtensionManifest {
  /** Unique and permanent, such as "red-frontier". */
  id: string;
  name: string;
  /** Three numbers, such as "1.4.0". */
  version: string;
}

/**
 * What an extension may do. Everything set up through this belongs to the
 * extension, and is undone when it shuts down.
 */
export interface ExtensionContext {
  readonly id: string;
  readonly places: { register: (place: PlaceRegistration) => void };
  readonly events: { on: <K extends GameEventName>(name: K, handler: GameEventHandler<K>) => void };
  /** Runs when the extension shuts down, for anything the context cannot undo. */
  readonly onShutdown: (cleanup: () => void) => void;
}

export interface Extension {
  manifest: ExtensionManifest;
  /** Registers content. Keep it quick: heavy work belongs in what it registers. */
  activate: (context: ExtensionContext) => void;
}

/** Checks the shape of an extension as it is written. */
export const defineExtension = (extension: Extension): Extension => extension;

export function createContext(id: string, scope: Scope): ExtensionContext {
  return {
    id,
    places: { register: (place) => scope.add(places.register(id, place)) },
    events: { on: (name, handler) => scope.add(gameEvents.on(name, handler)) },
    onShutdown: (cleanup) => scope.add(cleanup),
  };
}
