import { PALETTE } from '@/art/palette';

/*
 * Describes what a mod's files may contain. Everything in them comes from
 * strangers, so nothing is used until a format has read it. Each format returns
 * a fresh, complete value, and reports whatever it does not accept.
 */

export interface Problem {
  /** The file, and the way to the value inside it. */
  where: string;
  /** Written for the mod's author. */
  message: string;
}

export type Report = (where: string, message: string) => void;

export interface Format<T> {
  /** After a report, the value returned is meaningless and must not be used. */
  read: (value: unknown, where: string, report: Report) => T;
  /** Supplies the value when it is left out. Without this, it must be given. */
  missing?: () => T;
}

export type Infer<F> = F extends Format<infer T> ? T : never;
export type Result<T> = { ok: true; value: T } | { ok: false; problems: Problem[] };

/** Nobody reads more than this, and a hostile file could otherwise report forever. */
const MOST_PROBLEMS = 40;

/** Ends a check early. Finding and wording problems that nobody will see could freeze the game. */
const ENOUGH = Symbol('enough problems');

/** Collects problems while several things are checked together. */
export class Problems {
  readonly found: Problem[] = [];
  readonly report: Report = (where, message) => {
    if (this.found.length < MOST_PROBLEMS) this.found.push({ where, message });
  };

  result<T>(value: T): Result<T> {
    return this.found.length ? { ok: false, problems: this.found } : { ok: true, value };
  }
}

export function check<T>(format: Format<T>, value: unknown, where: string): Result<T> {
  const problems = new Problems();
  const report: Report = (place, message) => {
    problems.report(place, message);
    if (problems.found.length >= MOST_PROBLEMS) throw ENOUGH;
  };
  try {
    return problems.result(format.read(value, where, report));
  } catch (error) {
    if (error !== ENOUGH) throw error;
    return { ok: false, problems: problems.found };
  }
}

const INVALID = undefined as never;

const quote = (text: string) => `"${text.length > 40 ? `${text.slice(0, 40)}…` : text}"`;

function describe(value: unknown): string {
  if (typeof value === 'string') return quote(value);
  if (Array.isArray(value)) return 'a list';
  if (value === null) return 'null';
  return typeof value === 'object' ? 'an object' : String(value);
}

/** How many letters must change to turn one word into another. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** Says " Did you mean …?" if the word is nearly one of the choices. */
export function suggestion(word: string, choices: readonly string[]): string {
  if (word.length > 40) return '';
  const [best] = choices
    .map((choice) => ({ choice, off: distance(word.toLowerCase(), choice.toLowerCase()) }))
    .sort((a, b) => a.off - b.off);
  return best && best.off <= 2 ? ` Did you mean "${best.choice}"?` : '';
}

/** Characters that reorder text or cannot be seen. A name made of these could not be found in a list. */
const HIDDEN = /[\p{Cc}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/u;
/** Those that belong in ordinary writing and emoji, between characters that can be seen. */
const JOINERS = /(\S)(?:\u200c|\u200d|\ufe0e|\ufe0f)+/gu;
/** Marks piled up on one letter spill over whatever is above it. */
const PILED = /\p{M}{5}/u;

/** Text on screen. */
export const text = (longest: number): Format<string> => ({
  read: (value, where, report) => {
    if (typeof value !== 'string' || !value.trim()) report(where, `must be text, but is ${describe(value)}.`);
    else if (value.length > longest) report(where, `is ${value.length} characters long. The most is ${longest}.`);
    else if (HIDDEN.test(value.replace(JOINERS, '$1'))) report(where, 'has hidden control characters in it.');
    else if (PILED.test(value)) report(where, 'has too many marks on one letter.');
    else return value.trim();
    return INVALID;
  },
});

/** Text of a fixed pattern. `rule` finishes the sentence "It …". */
export const pattern = (shape: RegExp, rule: string): Format<string> => ({
  read: (value, where, report) => {
    if (typeof value === 'string' && shape.test(value)) return value;
    report(where, `${rule}, but is ${describe(value)}.`);
    return INVALID;
  },
});

export const number = (min: number, max: number): Format<number> => ({
  read: (value, where, report) => {
    if (typeof value !== 'number' || !Number.isFinite(value)) report(where, `must be a number, but is ${describe(value)}.`);
    else if (value < min || value > max) report(where, `must be from ${min} to ${max}, but is ${value}.`);
    else return value;
    return INVALID;
  },
});

export const whole = (min: number, max: number): Format<number> => ({
  read: (value, where, report) => {
    const result = number(min, max).read(value, where, report);
    if (result !== undefined && !Number.isInteger(result)) report(where, `must be a whole number, but is ${result}.`);
    return result;
  },
});

export const flag: Format<boolean> = {
  read: (value, where, report) => {
    if (typeof value === 'boolean') return value;
    report(where, `must be true or false, but is ${describe(value)}.`);
    return INVALID;
  },
};

export const oneOf = <const T extends string>(choices: readonly T[]): Format<T> => ({
  read: (value, where, report) => {
    const found = choices.find((choice) => choice === value);
    if (found !== undefined) return found;
    const hint = typeof value === 'string' ? suggestion(value, choices) : '';
    report(where, `cannot be ${describe(value)}. Use one of: ${choices.join(', ')}.${hint}`);
    return INVALID;
  },
});

const HEX = /^#[0-9a-f]{6}$/i;

/** A name from the game's palette, which suits it best, or any "#rrggbb". */
export const color: Format<string> = {
  read: (value, where, report) => {
    if (typeof value === 'string') {
      if (HEX.test(value)) return value.toLowerCase();
      if (Object.hasOwn(PALETTE, value)) return PALETTE[value as keyof typeof PALETTE];
    }
    const hint = typeof value === 'string' ? suggestion(value, Object.keys(PALETTE)) : '';
    report(where, `must be a palette colour or "#rrggbb", but is ${describe(value)}.${hint}`);
    return INVALID;
  },
};

export const list = <T>(format: Format<T>, least: number, most: number): Format<T[]> => ({
  read: (value, where, report) => {
    if (!Array.isArray(value)) report(where, `must be a list, but is ${describe(value)}.`);
    else if (value.length < least) report(where, `needs at least ${least}, but has ${value.length}.`);
    // Checked before looking inside, so a huge list costs nothing.
    else if (value.length > most) report(where, `has ${value.length} entries. The most is ${most}.`);
    else return Array.from(value, (entry, index) => format.read(entry, `${where}[${index}]`, report));
    return INVALID;
  },
});

/** A short list where each position has its own meaning, such as [x, z]. */
export const tuple = <const T extends readonly unknown[]>(
  formats: { readonly [K in keyof T]: Format<T[K]> }, meaning: string,
): Format<T> => ({
  read: (value, where, report) => {
    if (Array.isArray(value) && value.length === formats.length) {
      return formats.map((format, index) => format.read(value[index], `${where}[${index}]`, report)) as unknown as T;
    }
    report(where, `must be ${meaning}, but is ${describe(value)}.`);
    return INVALID;
  },
});

/** The least and the most of something, in that order. */
export const range = (min: number, max: number): Format<readonly [number, number]> => ({
  read: (value, where, report) => {
    const result = tuple<[number, number]>([number(min, max), number(min, max)], '[least, most]').read(value, where, report);
    if (result && result[0] > result[1]) report(where, 'must have the smaller number first.');
    return result;
  },
});

type Shape = Record<string, Format<unknown>>;
type Fields<S extends Shape> = { [K in keyof S]: Infer<S[K]> };

/** Every field must be known. A misspelt one is reported, not ignored. */
export const object = <S extends Shape>(shape: S): Format<Fields<S>> => ({
  read: (value, where, report) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      report(where, `must be an object, but is ${describe(value)}.`);
      return INVALID;
    }
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(shape, key)) {
        report(where, `has an unknown field ${quote(key)}.${suggestion(key, Object.keys(shape))}`);
      }
    }
    const entries = Object.entries(shape).map(([key, format]) => {
      if (Object.hasOwn(value, key)) {
        return [key, format.read((value as Record<string, unknown>)[key], `${where}.${key}`, report)];
      }
      if (!format.missing) report(`${where}.${key}`, 'is missing.');
      return [key, format.missing?.()];
    });
    return Object.fromEntries(entries) as Fields<S>;
  },
});

/** Named things. The names come from the author, so this returns a Map. */
export const dictionary = <T>(names: Format<string>, format: Format<T>, most: number): Format<Map<string, T>> => ({
  read: (value, where, report) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      report(where, `must be an object, but is ${describe(value)}.`);
      return INVALID;
    }
    const keys = Object.keys(value);
    if (keys.length > most) {
      report(where, `has ${keys.length} entries. The most is ${most}.`);
      return INVALID;
    }
    return new Map(keys.map((key) => [
      names.read(key, `${where} name`, report),
      format.read((value as Record<string, unknown>)[key], `${where}.${key}`, report),
    ]));
  },
});

export const optional = <T>(format: Format<T>): Format<T | undefined> => ({ ...format, missing: () => undefined });

export const withDefault = <T>(format: Format<T>, value: NoInfer<T>): Format<T> => ({ ...format, missing: () => value });
