/*
 * Keeps a mod that freezes or crashes the browser from doing so at every start.
 *
 * A note is left while something risky happens, and taken away once the game
 * has run for a while. A page that froze never takes it away, so the next start
 * finds it and leaves the mods out, once.
 */

const KEY = 'the-infinite-elsewhere.mods-at-risk';
/** How long a place must have been running to count as safe. */
const SETTLED_MS = 10_000;

/** Not the game's database, because a page about to freeze has no time to wait for that. */
function note(risky: boolean): void {
  try {
    if (risky) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is switched off, and so are mods.
  }
}

/** True if the game stopped suddenly last time while mods were on. Only says so once. */
export function stoppedSuddenly(): boolean {
  try {
    const found = localStorage.getItem(KEY) !== null;
    note(false);
    return found;
  } catch {
    return false;
  }
}

let crashed = false;
let watching = false;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Call before doing what could freeze the game. */
export function risk(): void {
  watching = true;
  clearTimeout(timer);
  note(true);
}

/** Call once it is done. The first moments afterwards still count. */
export function settle(): void {
  if (!watching) return;
  clearTimeout(timer);
  timer = setTimeout(() => crashed || note(false), SETTLED_MS);
}

/** The world broke, so whatever happens now, the next start leaves mods out. */
export function crash(): void {
  if (!watching) return;
  crashed = true;
  note(true);
}

/** Leaving the page, or only looking away from it, is not a crash. A frozen page never gets to say so. */
export function leave(): void {
  if (!crashed) note(false);
}
