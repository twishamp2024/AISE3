import { loops, voices, type LoopRegistration, type VoiceRegistration } from '@/systems/audio/sounds';
import { additions, type Addition } from '@/systems/dimensions/additions';
import { places, type PlaceRegistration } from '@/systems/dimensions/catalogue';
import { items, type ItemRegistration } from '@/systems/inventory/equipment';
import { displays, type PlaceDisplay } from '@/systems/portals/displays';
import { addPanel, type PanelRegistration } from '@/systems/session/panelStore';
import { gameEvents, type GameEventHandler, type GameEventName } from './events';
import type { Scope } from './scope';

export interface ExtensionManifest {
  /** Unique and permanent, such as "red-frontier". */
  id: string;
  name: string;
  /** Three numbers, such as "1.4.0". */
  version: string;
}

interface Registers<T> {
  register: (value: T) => void;
}

/**
 * What an extension may do. Everything set up through this belongs to the
 * extension, and is undone when it shuts down.
 */
export interface ExtensionContext {
  readonly id: string;
  readonly places: Registers<PlaceRegistration>;
  readonly panels: Registers<PanelRegistration>;
  readonly events: { on: <K extends GameEventName>(name: K, handler: GameEventHandler<K>) => void };
  /** Runs when the extension shuts down, for anything the context cannot undo. */
  readonly onShutdown: (cleanup: () => void) => void;
}

/** Adds what needs the 3D half of the game. */
export interface ContentContext extends ExtensionContext {
  readonly items: Registers<ItemRegistration>;
  readonly displays: Registers<PlaceDisplay>;
  readonly additions: Registers<Addition>;
  readonly voices: Registers<VoiceRegistration>;
  readonly loops: Registers<LoopRegistration>;
}

export type RegisterContent = (context: ContentContext) => void;

export interface Extension {
  manifest: ExtensionManifest;
  /** Runs before the title screen, so it must stay small and free of Three.js. */
  activate: (context: ExtensionContext) => void;
  /** Downloaded behind the title screen. Models, sounds and items belong here. */
  content?: () => Promise<{ default: RegisterContent }>;
}

/** Checks the shape of an extension as it is written. */
export const defineExtension = (extension: Extension): Extension => extension;
/** The same for the file that `content` downloads. */
export const defineContent = (register: RegisterContent): RegisterContent => register;

export function createContext(id: string, scope: Scope): ContentContext {
  return {
    id,
    places: { register: (place) => scope.add(places.register(id, place)) },
    panels: { register: (panel) => scope.add(addPanel(id, panel)) },
    items: { register: (item) => scope.add(items.register(id, item)) },
    displays: { register: (display) => scope.add(displays.register(id, display)) },
    additions: { register: (addition) => scope.add(additions.register(id, addition)) },
    voices: { register: (voice) => scope.add(voices.register(id, voice)) },
    loops: { register: (loop) => scope.add(loops.register(id, loop)) },
    events: { on: (name, handler) => scope.add(gameEvents.on(name, handler)) },
    onShutdown: (cleanup) => scope.add(cleanup),
  };
}
