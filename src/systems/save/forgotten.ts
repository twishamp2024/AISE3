const forgotten = new Set<string>();

/**
 * Stops the running game from writing a mod's progress back after the player
 * has deleted it. It lasts until the game restarts, as the mod itself does.
 */
export const stopSaving = (mod: string): void => void forgotten.add(mod);

export const isForgotten = (mod: string): boolean => forgotten.has(mod);
