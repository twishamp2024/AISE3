import { loops, voices } from '@/systems/audio/sounds';
import { check, Problems, type Format, type Report, type Result } from './format';
import { places } from '@/systems/dimensions/catalogue';
import { ADDITION, type AdditionData } from './formats/addition';
import { ITEM, type ItemData } from './formats/item';
import { modelFacets, solidParts } from './formats/model';
import { SOUNDS, type LoopData, type VoiceData } from './formats/sound';
import { PLANTS, WORLD, type PlantName, type WorldData } from './formats/world';
import { checkManifest, MANIFEST_FILE, type ModManifest } from './manifest';
import { modded, PERMISSIONS, type Permission } from './permissions';
import { landscape } from './builders/terrain';

/** A mod that has been read and found to be sound. Every name in it is a full id. */
export interface Mod {
  manifest: ModManifest;
  worlds: WorldData[];
  additions: AdditionData[];
  items: ItemData[];
  voices: VoiceData[];
  loops: LoopData[];
  /** Source code. Never run it outside the sandbox. */
  script?: string;
  /** What it uses from other mods, which is only known to exist once they run. */
  borrowed: Borrowed[];
}

export interface Borrowed {
  kind: 'voice' | 'loop' | 'item' | 'world';
  id: string;
}

/** What one world may hold, so that it runs on an ordinary computer. */
export const LIMITS = { facets: 250_000, solids: 600, addedFacets: 20_000, addedSolids: 80, script: 100_000 } as const;

/** Deeper than this and the explorer's head goes under. */
const WADEABLE = 1.25;
/** Nothing may stand this close to the portal, or explorers could step out inside it. */
const PORTAL_ROOM = 3;

/**
 * Reads a whole mod. `files` maps paths inside the mod to parsed JSON. Call
 * this once the game's own content has loaded, because mods may refer to it.
 */
export function readMod(files: ReadonlyMap<string, unknown>): Result<Mod> {
  if (!files.has(MANIFEST_FILE)) {
    return { ok: false, problems: [{ where: MANIFEST_FILE, message: 'is missing. Every mod needs one.' }] };
  }
  const checked = checkManifest(files.get(MANIFEST_FILE));
  if (!checked.ok) return checked;
  const manifest = checked.value;
  const problems = new Problems();

  const read = <T>(paths: readonly string[], format: Format<T>) =>
    paths.flatMap((where) => {
      if (!files.has(where)) problems.report(where, `is listed in ${MANIFEST_FILE}, but is not in the mod.`);
      else {
        const result = check(format, files.get(where), where);
        if (result.ok) return [{ where, data: result.value }];
        result.problems.forEach((problem) => problems.report(problem.where, problem.message));
      }
      return [];
    });
  const worlds = read(manifest.content.worlds, WORLD);
  const additions = read(manifest.content.additions, ADDITION);
  const items = read(manifest.content.items, ITEM);
  const sounds = read(manifest.content.sounds, SOUNDS);
  const { script: scriptFile } = manifest.content;
  const script = scriptFile === undefined ? undefined : files.get(scriptFile);
  if (scriptFile !== undefined) {
    if (typeof script !== 'string') problems.report(scriptFile, `is listed in ${MANIFEST_FILE}, but is not in the mod.`);
    else if (script.length > LIMITS.script) problems.report(scriptFile, `is ${script.length} characters long. The most is ${LIMITS.script}.`);
  }
  // Checks that compare files would only repeat what is already wrong.
  if (problems.found.length) return { ok: false, problems: problems.found };

  const mod: Mod = {
    manifest,
    worlds: worlds.map(({ data }) => data),
    additions: additions.map(({ data }) => data),
    items: items.map(({ data }) => data),
    voices: sounds.flatMap(({ data }) => data.voices),
    loops: sounds.flatMap(({ data }) => data.loops),
    script: script as string | undefined,
    borrowed: [],
  };
  checkPermissions(mod, problems.report);
  for (const [kind, all] of [['world', mod.worlds], ['item', mod.items], ['voice', mod.voices], ['loop', mod.loops]] as const) {
    for (const id of repeated(all.map((each) => each.id))) problems.report(MANIFEST_FILE, `has two ${kind}s called "${id}".`);
  }

  const voice = namesOf('voice', mod, mod.voices, (id) => voices.has(id));
  const loop = namesOf('loop', mod, mod.loops, (id) => loops.has(id));
  // The game's own finds are part of exploring its worlds, so mods cannot hand them out.
  const item = namesOf('item', mod, mod.items, () => false);
  // Its own worlds already have a file of their own to put things in.
  const world = namesOf('world', mod, [], (id) => places.has(id) && places.get(id).kind !== 'test' && !id.includes(':'));
  const { report } = problems;
  const named = <T extends Pick<WorldData, 'objects' | 'finds'>>(data: T, where: string) => ({
    ...data,
    objects: data.objects.map((object, index) => ({
      ...object,
      hum: object.hum && { ...object.hum, loop: loop(object.hum.loop, `${where}.objects[${index}].hum.loop`, report) },
    })),
    finds: data.finds.map((find, index) => ({ ...find, item: item(find.item, `${where}.finds[${index}].item`, report) })),
  });

  const full: Mod = {
    ...mod,
    items: items.map(({ where, data }) => ({
      ...data, stepSound: data.stepSound && voice(data.stepSound, `${where}.stepSound`, report),
    })),
    additions: additions.map(({ where, data }) => {
      checkAddition(data, where, report);
      if (mod.worlds.some(({ id }) => id === data.world)) {
        report(`${where}.world`, 'is a world of this mod. Put things straight into its own file.');
        return data;
      }
      return { ...named(data, where), world: world(data.world, `${where}.world`, report) };
    }),
    worlds: worlds.map(({ where, data }) => {
      checkWorld(data, where, report);
      return {
        ...named(data, where),
        sound: {
          ...data.sound,
          calls: data.sound.calls.map((call, index) => ({
            ...call, voice: voice(call.voice, `${where}.sound.calls[${index}].voice`, report),
          })),
        },
      };
    }),
  };
  for (const id of repeated(full.additions.map((each) => each.world))) report(MANIFEST_FILE, `adds to "${id}" in two files. Put it all in one.`);
  return problems.result(full);
}

const repeated = (ids: readonly string[]) => new Set(ids.filter((id, index) => ids.indexOf(id) !== index));

const WHAT = { worlds: 'worlds', additions: 'things to other worlds', items: 'items', sounds: 'sounds' } as const;

function checkPermissions({ manifest, worlds, additions, items, voices, loops, script }: Mod, report: Report): void {
  const used: Record<Permission, boolean> = {
    worlds: worlds.length > 0, additions: additions.length > 0, items: items.length > 0, sounds: voices.length + loops.length > 0,
    script: script !== undefined,
  };
  for (const name of Object.keys(PERMISSIONS) as Permission[]) {
    const asked = manifest.permissions.includes(name);
    if (used[name] && !asked) report(`${MANIFEST_FILE}.permissions`, `must include "${name}", because the mod ${name === 'script' ? 'has a script' : `adds ${WHAT[name]}`}.`);
    if (asked && !used[name]) report(`${MANIFEST_FILE}.permissions`, `asks for "${name}", but the mod ${name === 'script' ? 'has no script' : `adds no ${WHAT[name]}`}.`);
  }
}

/**
 * Turns a name in a file into a full id. The mod's own things come first, so a
 * name the game starts to use later never changes what an older mod means.
 */
function namesOf(
  kind: Borrowed['kind'], { manifest: { id, dependencies, optionalDependencies }, borrowed }: Mod, own: readonly { id: string }[], inGame: (id: string) => boolean,
) {
  const names = new Set(own.map((each) => each.id));
  return (name: string, where: string, report: Report): string => {
    const [other] = name.split(':');
    if (name.includes(':')) {
      // Whether the other mod really has it is only known once both are there.
      if (other !== id && dependencies.has(other)) {
        borrowed.push({ kind, id: name });
        return name;
      }
      const optional = optionalDependencies.has(other);
      if (optional && kind === 'world') return name;
      report(where, other === id
        ? `is in this mod, so leave out "${id}:".`
        : optional ? `belongs to the mod "${other}", which is optional. Only the "world" of an addition can.`
        : `belongs to the mod "${other}", which is not listed in "dependencies".`);
    } else if (names.has(name)) return modded(id, name);
    else if (!inGame(name)) report(where, `names ${kind === 'item' ? 'an' : 'a'} ${kind} that does not exist: "${name}".`);
    return name;
  };
}

/** Looks at each object, and returns what they cost together. */
function checkObjects({ models, objects }: Pick<WorldData, 'models' | 'objects'>, where: string, report: Report, portal?: readonly [number, number]) {
  let facets = 0;
  let solids = 0;
  objects.forEach(({ model, at }, index) => {
    const parts = models.get(model);
    if (!parts) return report(`${where}.objects[${index}].model`, `names a model that does not exist: "${model}".`);
    facets += modelFacets(parts);
    const solid = solidParts(parts);
    solids += solid;
    if (solid && portal && Math.hypot(at[0] - portal[0], at[1] - portal[1]) < PORTAL_ROOM) {
      report(`${where}.objects[${index}].at`, `is too close to the portal. Keep solid things ${PORTAL_ROOM} m away.`);
    }
  });
  return { facets, solids };
}

function checkAddition(addition: AdditionData, where: string, report: Report): void {
  const { objects, finds } = addition;
  if (!objects.length && !finds.length) report(where, 'adds nothing. Give it "objects" or "finds".');
  for (const id of repeated([...objects.flatMap(({ read }) => read?.id ?? []), ...finds.map(({ item }) => item)])) {
    report(where, `has two things to use called "${id}".`);
  }
  const { facets, solids } = checkObjects(addition, where, report);
  if (facets > LIMITS.addedFacets) report(where, `has ${facets} facets. The most to add to a world is ${LIMITS.addedFacets}.`);
  if (solids > LIMITS.addedSolids) report(where, `has ${solids} solid parts. The most to add to a world is ${LIMITS.addedSolids}.`);
}

/** Catches what no single field can: things that are wrong only together. */
function checkWorld(world: WorldData, where: string, report: Report): void {
  const { radius, ground, water, portal, paths, models, objects, plants, lanterns, finds } = world;

  const inside = (at: readonly [number, number], path: string, room = 0) => {
    if (Math.hypot(...at) > radius - room) report(`${where}.${path}`, `is too close to the edge, or past it. The world's radius is ${radius}.`);
  };
  inside(portal.at, 'portal.at', 7);
  objects.forEach(({ at, read }, index) => read && inside(at, `objects[${index}].at`));
  lanterns.forEach(({ at }, index) => inside(at, `lanterns[${index}].at`));
  finds.forEach(({ at }, index) => inside(at, `finds[${index}].at`));
  if (world.haze.near >= world.haze.far) report(`${where}.haze`, 'must have a "near" that is less than its "far".');
  if (ground.ridge === undefined && !water) report(`${where}.ground`, 'needs a "ridge", or the world needs "water" for its shore.');
  paths.forEach((path, index) => {
    if (path.some(([x, z], step) => step > 0 && x === path[step - 1][0] && z === path[step - 1][1])) {
      report(`${where}.paths[${index}]`, 'has the same point twice in a row.');
    }
  });

  const ids = [...objects.flatMap(({ read }) => read?.id ?? []), ...lanterns.map(({ id }) => id), ...finds.map(({ item }) => item)];
  for (const id of repeated(ids)) report(where, `has two things to use called "${id}".`);

  for (const [name] of models) if (Object.hasOwn(PLANTS, name)) report(`${where}.models.${name}`, 'has the name of one of the game’s plants.');
  let { facets, solids } = checkObjects(world, where, report, portal.at);
  plants.forEach(({ what, count, colors, solid }, index) => {
    const path = `${where}.plants[${index}]`;
    const parts = models.get(what);
    if (parts) {
      if (colors) report(`${path}.colors`, 'only works for the game’s plants. Colour the model instead.');
      facets += count * modelFacets(parts);
      solids += solid ? count * solidParts(parts) : 0;
    } else if (Object.hasOwn(PLANTS, what)) {
      const plant = PLANTS[what as PlantName];
      if (colors && colors.length > plant.colors.length) {
        report(`${path}.colors`, `has too many colours. A ${what} takes ${plant.colors.length}.`);
      }
      facets += count * plant.facets;
      solids += ['grass', 'flower', 'bush'].includes(what) ? 0 : count;
    } else report(`${path}.what`, `names neither a model of this world nor one of: ${Object.keys(PLANTS).join(', ')}.`);
  });
  if (facets > LIMITS.facets) report(where, `has about ${facets} facets. The most is ${LIMITS.facets}.`);
  if (solids > LIMITS.solids) report(where, `has ${solids} solid things. The most is ${LIMITS.solids}.`);

  if (water) {
    const { height, portal: { position } } = landscape(world);
    if (position[1] < water.level + 0.2) report(`${where}.portal`, 'is under water. Raise the ground there, or set its "height".');
    for (let x = -radius; x <= radius; x += 2) {
      for (let z = -radius; z <= radius; z += 2) {
        if (Math.hypot(x, z) > radius - 6 || height(x, z) >= water.level - WADEABLE) continue;
        return report(`${where}.water`, `is too deep to wade through at [${Math.round(x)}, ${Math.round(z)}].`);
      }
    }
  }
}
