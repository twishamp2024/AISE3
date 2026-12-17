import {
  check, dictionary, list, object, oneOf, optional, pattern, Problems, text, withDefault, type Format, type Infer, type Result,
} from './format';
import { PERMISSION_NAMES } from './permissions';
import { API_VERSION, isRange, isVersion, satisfies } from './version';

export const MANIFEST_FILE = 'mod.json';

/** The name of one thing, unique within its mod. Permanent, as saved games refer to it. */
export const localName = pattern(
  /^(?=.{1,40}$)[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, 'must be lower-case letters, numbers and single hyphens, up to 40',
);

const satisfying = (test: (value: string) => boolean, rule: string): Format<string> => ({
  read: (value, where, report) => {
    if (typeof value === 'string' && test(value)) return value;
    report(where, rule);
    return undefined as never;
  },
});

const version = satisfying(isVersion, 'must be three numbers, such as "1.0.0".');
const versionRange = satisfying(isRange, 'must be a range of versions, such as "^1.0.0".');

/** Always inside the mod: there is no way to write one that climbs out of it. */
export const MOD_FILE = /^(?=.{1,100}$)(?:[a-z0-9_-]+\/){0,4}[a-z0-9_-]+\.json$/i;
export const SCRIPT_FILE = /^(?=.{1,100}$)(?:[a-z0-9_-]+\/){0,4}[a-z0-9_-]+\.js$/i;

const file = pattern(MOD_FILE, 'must be a path such as "worlds/orchard.json"');
const files = (most: number) => withDefault(list(file, 0, most), []);

const otherMods = withDefault(dictionary(localName, versionRange, 20), new Map());

const MANIFEST = object({
  id: localName,
  name: text(50),
  version,
  /** Versions of the modding API that this was written for. */
  api: versionRange,
  description: text(300),
  author: optional(text(60)),
  permissions: withDefault(list(oneOf(PERMISSION_NAMES), 0, PERMISSION_NAMES.length), []),
  /** Mods that must be present too, and which versions of them will do. */
  dependencies: otherMods,
  /** Mods whose worlds it adds to if they are there. It starts without them too. */
  optionalDependencies: otherMods,
  /** Mods that it must not run beside. */
  conflicts: otherMods,
  content: object({
    worlds: files(8),
    /** Things for worlds that belong to the game or to other mods. */
    additions: files(12), items: files(24), sounds: files(8),
    /** One file of JavaScript. It runs in a sandbox, with only the script API. */
    script: optional(pattern(SCRIPT_FILE, 'must be a path such as "script.js"')),
  }),
});

export type ModManifest = Infer<typeof MANIFEST>;

/** The versions of the modding API that a mod wants, if this game's is not among them. */
export function otherApi(manifest: unknown): string | null {
  const api = typeof manifest === 'object' && manifest !== null && 'api' in manifest ? manifest.api : undefined;
  return typeof api === 'string' && isRange(api) && !satisfies(API_VERSION, api) ? api : null;
}

/** Reads `mod.json`. A mod made for another version of the game is told so first. */
export function checkManifest(value: unknown): Result<ModManifest> {
  // Looked at alone, because a newer format may have fields this game does not know.
  const api = otherApi(value);
  if (api !== null) {
    return { ok: false, problems: [{
      where: `${MANIFEST_FILE}.api`,
      message: `needs version ${api} of the modding API, but this game has ${API_VERSION}.`,
    }] };
  }
  const checked = check(MANIFEST, value, MANIFEST_FILE);
  return checked.ok ? checkOthers(checked.value) : checked;
}

/** A mod can stand in only one relation to another, and in none to itself. */
function checkOthers(manifest: ModManifest): Result<ModManifest> {
  const problems = new Problems();
  const said = new Map<string, string>();
  for (const field of ['dependencies', 'optionalDependencies', 'conflicts'] as const) {
    for (const id of manifest[field].keys()) {
      const where = `${MANIFEST_FILE}.${field}`;
      if (id === manifest.id) problems.report(where, 'names this mod itself.');
      else if (said.has(id)) problems.report(where, `names "${id}", which is in "${said.get(id)}" too. Use one of them.`);
      said.set(id, field);
    }
  }
  return problems.result(manifest);
}
