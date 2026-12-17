import { Problems, type Result } from '../format';
import { MOD_FILE, SCRIPT_FILE } from '../manifest';
import { readMod, type Mod } from '../modPackage';

/** The files of a mod as text, by their path inside it. */
export type ModFiles = Readonly<Record<string, string>>;

export const PACKAGE_LIMITS = { files: 100, characters: 2_000_000 } as const;

/** Reads a mod from text. Files that could not be part of one are ignored. */
export function openPackage(files: ModFiles): Result<Mod> {
  const problems = new Problems();
  const usable = Object.entries(files).filter(([path]) => MOD_FILE.test(path) || SCRIPT_FILE.test(path));
  const characters = usable.reduce((sum, [, text]) => sum + text.length, 0);
  if (usable.length > PACKAGE_LIMITS.files) problems.report('The mod', `has ${usable.length} files. The most is ${PACKAGE_LIMITS.files}.`);
  if (characters > PACKAGE_LIMITS.characters) problems.report('The mod', `is too big. The most is ${PACKAGE_LIMITS.characters} characters.`);
  if (problems.found.length) return { ok: false, problems: problems.found };

  const parsed = new Map<string, unknown>();
  for (const [path, text] of usable) {
    if (SCRIPT_FILE.test(path)) {
      parsed.set(path, text);
      continue;
    }
    try {
      parsed.set(path, JSON.parse(text));
    } catch (error) {
      problems.report(path, `is not valid JSON. ${error instanceof Error ? error.message : ''}`.trim());
    }
  }
  return problems.found.length ? { ok: false, problems: problems.found } : readMod(parsed);
}
