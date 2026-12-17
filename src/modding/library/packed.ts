import type { Problem, Result } from '../format';
import { MANIFEST_FILE, MOD_FILE, SCRIPT_FILE } from '../manifest';
import { PACKAGE_LIMITS, type ModFiles } from './package';

/** A file that has not been read yet, in a zip or a folder. */
export interface PackedFile {
  /** Null if it holds more than `most` bytes. Throws, with a message for players, if it is damaged. */
  read: (most: number) => Promise<Uint8Array | null>;
}

export type Packed = ReadonlyMap<string, PackedFile>;

/** No character of text takes more bytes than this in UTF-8. */
const MOST_BYTES = PACKAGE_LIMITS.characters * 3;
/** Folders that a computer or an editor adds. */
const HIDDEN = /(?:^|\/)(?:__MACOSX|node_modules|\.[^/]*)\//;

const wrong = (message: string, where = 'The mod'): { ok: false; problems: Problem[] } => ({ ok: false, problems: [{ where, message }] });

/** Every path that a manifest names. Nothing about it has been checked yet. */
function pathsIn(manifest: string): string[] {
  let content: unknown;
  try {
    content = (JSON.parse(manifest) as { content?: unknown } | null)?.content;
  } catch {
    return [];
  }
  if (typeof content !== 'object' || content === null) return [];
  const paths = Object.values(content).flat().filter((path): path is string => typeof path === 'string');
  return [...new Set(paths)].filter((path) => MOD_FILE.test(path) || SCRIPT_FILE.test(path)).slice(0, PACKAGE_LIMITS.files);
}

/**
 * Finds the one mod in a zip or a folder, and reads the files it names. The
 * rest, such as pictures and notes, is never looked at.
 */
export async function gather(packed: Packed): Promise<Result<ModFiles>> {
  const manifests = [...packed.keys()]
    .filter((path) => !HIDDEN.test(path) && (path === MANIFEST_FILE || path.endsWith(`/${MANIFEST_FILE}`)))
    .map((path) => path.slice(0, -MANIFEST_FILE.length))
    .sort((a, b) => a.split('/').length - b.split('/').length);
  if (!manifests.length) return wrong(`There is no ${MANIFEST_FILE} in there, so it is not a mod.`, 'What you chose');
  const [root, next] = manifests;
  if (next !== undefined && next.split('/').length === root.split('/').length) {
    return wrong('There is more than one mod in there. Choose them one at a time.', 'What you chose');
  }

  const files: Record<string, string> = {};
  let left = MOST_BYTES;
  const read = async (path: string): Promise<Problem | null> => {
    const file = packed.get(root + path);
    // Whatever is missing is reported once the manifest has been understood.
    if (!file) return null;
    const bytes = await file.read(left);
    if (!bytes) return { where: 'The mod', message: `is too big. The most is ${PACKAGE_LIMITS.characters} characters.` };
    left -= bytes.length;
    try {
      files[path] = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      return null;
    } catch {
      return { where: path, message: 'is not a text file. Save it as UTF-8.' };
    }
  };
  try {
    const problem = await read(MANIFEST_FILE);
    if (problem) return { ok: false, problems: [problem] };
    for (const path of pathsIn(files[MANIFEST_FILE])) {
      const found = path === MANIFEST_FILE ? null : await read(path);
      if (found) return { ok: false, problems: [found] };
    }
  } catch (error) {
    return wrong(error instanceof Error ? error.message : String(error), 'What you chose');
  }
  return { ok: true, value: files };
}

/** A folder the player chose. Its own name comes first in every path. */
export const folderOf = (files: Iterable<File>): Packed =>
  new Map([...files].map((file) => [
    file.webkitRelativePath || file.name,
    { read: async (most) => (file.size > most ? null : new Uint8Array(await file.arrayBuffer())) },
  ]));
