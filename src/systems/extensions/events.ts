/** What an extension can be told about. Each is sent after it has happened. */
export interface GameEvents {
  /** The explorer stands in a place that has finished building. */
  'place:entered': { place: string };
  'place:left': { place: string };
  /** E was pressed on an object. */
  'object:used': { id: string; place: string };
  /** A description was opened. */
  'object:inspected': { id: string; place: string; title: string };
  /** Something was put in the bag for the first time. */
  'item:found': { item: string; place: string };
  'photo:taken': { place: string };
}

export type GameEventName = keyof GameEvents;
export type GameEventHandler<K extends GameEventName> = (event: Readonly<GameEvents[K]>) => void;

/** Tells listeners what happened. One that fails never stops the others, or the game. */
export class EventBus {
  private readonly handlers = new Map<GameEventName, Set<GameEventHandler<never>>>();

  /** Returns a function that stops listening. */
  on<K extends GameEventName>(name: K, handler: GameEventHandler<K>): () => void {
    const listeners = this.handlers.get(name) ?? new Set();
    this.handlers.set(name, listeners);
    // Wrapped, so listening twice with one function counts as two listeners.
    const listener: GameEventHandler<K> = (event) => handler(event);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  emit<K extends GameEventName>(name: K, event: GameEvents[K]): void {
    // Copied, because a listener may stop listening while it is being told.
    for (const handler of [...(this.handlers.get(name) ?? [])] as GameEventHandler<K>[]) {
      try {
        handler(event);
      } catch (error) {
        console.error(`Something listening for "${name}" failed.`, error);
      }
    }
  }
}

export const gameEvents = new EventBus();
