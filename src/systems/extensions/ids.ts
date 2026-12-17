/**
 * The mod that something belongs to, or null if it came with the game. Only
 * ids from mods have a colon, as in "quiet-orchard:pear".
 */
export function modOf(id: string): string | null {
  const colon = id.indexOf(':');
  return colon < 0 ? null : id.slice(0, colon);
}
