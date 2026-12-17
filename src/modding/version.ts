/**
 * The version of everything a mod can rely on: its file formats and
 * permissions. It stays below 1 until mods have been tried in Firefox, and the
 * guides for authors are written.
 *
 * - Raise the last number for fixes that no mod can notice.
 * - Raise the middle one when something is added. Below 1, also when something breaks.
 * - From 1.0.0 on, raise the first one when an existing mod could break.
 */
export const API_VERSION = '0.3.0';

type Version = readonly [major: number, minor: number, patch: number];

const VERSION = /^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/;
const RANGE = /^(\^|~|>=|)(\d.*)$/;

function parseVersion(text: string): Version | null {
  const match = VERSION.exec(text);
  return match && [Number(match[1]), Number(match[2]), Number(match[3])];
}

const compare = (a: Version, b: Version) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

export const isVersion = (text: string) => parseVersion(text) !== null;

/** `^1.2.0`, `~1.2.0`, `>=1.2.0`, an exact version, or `*` for any. */
export const isRange = (text: string) => text === '*' || isVersion(RANGE.exec(text)?.[2] ?? '');

/** Whether a version is one that a range allows. False if either makes no sense. */
export function satisfies(version: string, range: string): boolean {
  const actual = parseVersion(version);
  if (!actual) return false;
  if (range === '*') return true;
  const match = RANGE.exec(range);
  const wanted = match && parseVersion(match[2]);
  if (!wanted || compare(actual, wanted) < 0) return false;

  const [major, minor, patch] = wanted;
  switch (match[1]) {
    case '>=': return true;
    case '~': return actual[0] === major && actual[1] === minor;
    case '^':
      // The first number that is not zero is the one that promises nothing breaks.
      if (major > 0) return actual[0] === major;
      if (minor > 0) return actual[0] === 0 && actual[1] === minor;
      return actual[0] === 0 && actual[1] === 0 && actual[2] === patch;
    default: return compare(actual, wanted) === 0;
  }
}
