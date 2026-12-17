import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PALETTE } from '@/art/palette';
import { makeLoop } from '@/systems/audio/loops';
import { loops, voices } from '@/systems/audio/sounds';
import { places } from '@/systems/dimensions/catalogue';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import { resolveArrival } from '@/systems/dimensions/place';
import { createContext } from '@/systems/extensions/extension';
import { ExtensionHost } from '@/systems/extensions/extensionHost';
import { Scope } from '@/systems/extensions/scope';
import { createGear, items } from '@/systems/inventory/equipment';
import { displays } from '@/systems/portals/displays';
import { emblemGeometry } from '@/systems/portals/emblems';
import { slopeAt } from '@/world/shared/terrainMesh';
import { check, color, text } from '@/modding/format';
import { partFacets, SHAPES, smallModel } from '@/modding/formats/model';
import { PLANTS, type PlantName } from '@/modding/formats/world';
import { modExtension } from '@/modding/modExtension';
import { readMod, type Mod } from '@/modding/modPackage';
import { limitContext, PERMISSION_NAMES } from '@/modding/permissions';
import { API_VERSION, isRange, satisfies } from '@/modding/version';
import { partGeometry } from '@/modding/builders/model';
import { plantFrom } from '@/modding/builders/plants';
import { hullsOf } from '@/modding/builders/things';
import { planWorld } from '@/modding/builders/world';
import { landscape } from '@/modding/builders/terrain';

/* The example in the reference is the mod these tests use, so it always works. */
const REFERENCE = readFileSync('docs/modding-api.md', 'utf8');
const EXAMPLE = new Map([...REFERENCE.matchAll(/^```(?:json|js) (\S+)\n([\s\S]*?)^```/gm)].map(([, file, json]) => [file, json]));

// Loosely typed on purpose: these tests put every kind of wrong thing in.
type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
type Change = (file: Json, files: Map<string, Json>) => void;

function example(changes: Record<string, Change> = {}) {
  const files = new Map<string, Json>([...EXAMPLE].map(([file, text]) => [file, file.endsWith('.js') ? text : JSON.parse(text)]));
  for (const [file, change] of Object.entries(changes)) change(files.get(file), files);
  return files;
}

const MOD = 'mod.json';
const WORLD = 'worlds/orchard.json';
const ITEM = 'items/pear.json';
const SOUNDS = 'sounds/orchard.json';

const problemsWith = (changes: Record<string, Change>) => {
  const result = readMod(example(changes));
  return result.ok ? [] : result.problems.map(({ where, message }) => `${where}: ${message}`);
};

function readExample(): Mod {
  const result = readMod(example());
  if (!result.ok) throw new Error(JSON.stringify(result.problems));
  return result.value;
}

describe('versions', () => {
  it.each([
    ['1.2.3', '^1.2.0', true], ['1.9.0', '^1.2.0', true], ['2.0.0', '^1.2.0', false], ['1.1.9', '^1.2.0', false],
    ['0.1.5', '^0.1.0', true], ['0.2.0', '^0.1.0', false], ['0.0.3', '^0.0.3', true], ['0.0.4', '^0.0.3', false],
    ['1.2.9', '~1.2.3', true], ['1.3.0', '~1.2.3', false], ['3.0.0', '>=1.2.3', true], ['1.2.2', '>=1.2.3', false],
    ['1.2.3', '1.2.3', true], ['1.2.4', '1.2.3', false], ['9.9.9', '*', true], ['1.10.0', '>=1.9.0', true],
    ['nonsense', '*', false], ['1.0.0', 'nonsense', false],
  ])('%s with %s: %s', (version, range, allowed) => expect(satisfies(version, range)).toBe(allowed));

  it('knows a range when it sees one', () => {
    expect(['*', '1.0.0', '^1.0.0', '~1.0.0', '>=1.0.0'].every(isRange)).toBe(true);
    expect(['', '^', '1', '1.0', 'latest', '^1.0.0 || 2.0.0', '01.0.0', '1.0.0-beta'].some(isRange)).toBe(false);
  });
});

describe('the example in the reference', () => {
  it('is a whole mod with nothing wrong in it', () => {
    expect([...EXAMPLE.keys()]).toEqual([MOD, WORLD, ITEM, SOUNDS, 'script.js']);
    const mod = readExample();
    expect(satisfies(API_VERSION, mod.manifest.api)).toBe(true);
    expect(REFERENCE).toContain(`Version **${API_VERSION}**`);
    expect(mod.worlds[0].finds[0].item).toBe('quiet-orchard:pear');
    expect(mod.worlds[0].sound.calls.map(({ voice }) => voice)).toEqual(['songbird', 'quiet-orchard:pear-bell']);
    expect(mod.worlds[0].ground.colors.main).toBe(PALETTE.grass);
  });

  it('names only plants, shapes and voices that exist', () => {
    for (const plant of Object.keys(PLANTS)) expect(REFERENCE).toContain(`\`${plant}\``);
    for (const shape of SHAPES) expect(REFERENCE).toContain(`\`${shape}\``);
    const named = /Voices from the game\*\* include ([\s\S]*?)\. \*\*Loops:\*\* (.*)\./.exec(REFERENCE)!;
    const words = (part: string) => [...part.matchAll(/`(\w+)`/g)].map(([, word]) => word);
    for (const voice of words(named[1])) expect(voices.has(voice), voice).toBe(true);
    for (const loop of words(named[2])) expect(loops.has(loop), loop).toBe(true);
  });
});

describe('reading a mod', () => {
  it('needs a manifest', () => {
    expect(problemsWith({ [MOD]: (_, files) => files.delete(MOD) })).toEqual(['mod.json: is missing. Every mod needs one.']);
  });

  it('says first if it was made for another version, whatever else is in it', () => {
    expect(problemsWith({ [MOD]: (mod) => Object.assign(mod, { api: '^9.0.0', shiny: true }) }))
      .toEqual([`mod.json.api: needs version ^9.0.0 of the modding API, but this game has ${API_VERSION}.`]);
  });

  const cases: [string, string, Change, string][] = [
    ['a misspelt field', WORLD, (w) => { w.ground.colors.clif = 'cliff'; }, 'worlds/orchard.json.ground.colors: has an unknown field "clif". Did you mean "cliff"?'],
    ['a number out of range', WORLD, (w) => { w.ground.hills[0].radius = 90; }, 'worlds/orchard.json.ground.hills[0].radius: must be from 3 to 40, but is 90.'],
    ['a missing field', WORLD, (w) => { delete w.sun; }, 'worlds/orchard.json.sun: is missing.'],
    ['a misspelt colour', ITEM, (i) => { i.model[0].color = 'brasss'; }, 'items/pear.json.model[0].color: must be a palette colour or "#rrggbb", but is "brasss". Did you mean "brass"?'],
    ['a permission it forgot', MOD, (m) => { m.permissions = ['worlds', 'sounds']; }, 'mod.json.permissions: must include "items", because the mod adds items.'],
    ['a permission it has no use for', MOD, (m) => { m.content.items = []; }, 'mod.json.permissions: asks for "items", but the mod adds no items.'],
    ['a file that is not there', MOD, (m) => { m.content.worlds.push('worlds/attic.json'); }, 'worlds/attic.json: is listed in mod.json, but is not in the mod.'],
    ['a path out of the mod', MOD, (m) => { m.content.worlds = ['../save.json']; }, 'mod.json.content.worlds[0]: must be a path such as "worlds/orchard.json", but is "../save.json".'],
    ['a voice that does not exist', ITEM, (i) => { i.stepSound = 'kazoo'; }, 'items/pear.json.stepSound: names a voice that does not exist: "kazoo".'],
    ['a mod it does not depend on', ITEM, (i) => { i.stepSound = 'brass-band:kazoo'; }, 'items/pear.json.stepSound: belongs to the mod "brass-band", which is not listed in "dependencies".'],
    ['one of the game’s own finds', WORLD, (w) => { w.finds[0].item = 'lamp'; }, 'worlds/orchard.json.finds[0].item: names an item that does not exist: "lamp".'],
    ['a model that does not exist', WORLD, (w) => { w.objects[0].model = 'pres'; }, 'worlds/orchard.json.objects[0].model: names a model that does not exist: "pres".'],
    ['the same point twice in a path', WORLD, (w) => { w.paths[0] = [[1, 1], [1, 1]]; }, 'worlds/orchard.json.paths[0]: has the same point twice in a row.'],
    ['a wall in the portal', WORLD, (w) => { w.objects[0].at = [1, 17]; }, 'worlds/orchard.json.objects[0].at: is too close to the portal. Keep solid things 3 m away.'],
    ['a shore with no water', WORLD, (w) => { delete w.water; }, 'worlds/orchard.json.ground: needs a "ridge", or the world needs "water" for its shore.'],
    ['a portal under water', WORLD, (w) => { w.portal.height = -0.5; }, 'worlds/orchard.json.portal: is under water. Raise the ground there, or set its "height".'],
    ['a find nobody could reach', WORLD, (w) => { w.finds[0].at = [40, 0]; }, 'worlds/orchard.json.finds[0].at: is too close to the edge, or past it. The world\'s radius is 30.'],
    ['two sounds with one name', SOUNDS, (s) => { s.voices.push(s.voices[0]); }, 'mod.json: has two voices called "pear-bell".'],
    ['a name with a colon', ITEM, (i) => { i.id = 'game:lamp'; }, 'items/pear.json.id: must be lower-case letters, numbers and single hyphens, up to 40, but is "game:lamp".'],
    ['text that runs backwards', ITEM, (i) => { i.name = 'pear‮reap'; }, 'items/pear.json.name: has hidden control characters in it.'],
  ];
  it.each(cases)('explains %s', (_, file, change, message) => expect(problemsWith({ [file]: change })).toContain(message));

  it('spots water that is too deep', () => {
    expect(problemsWith({ [WORLD]: (w) => { w.ground.hills.push({ at: [4, -2], radius: 12, height: -4 }); } })[0])
      .toMatch(/water: is too deep to wade through at \[/);
  });

  it('refuses a world too heavy to run', () => {
    const crowd = Array.from({ length: 8 }, () => ({ what: 'broadleaf', count: 800 }));
    const found = problemsWith({ [WORLD]: (w) => { w.plants = crowd; } });
    expect(found).toHaveLength(2);
    expect(found[0]).toContain('The most is 250000');
    expect(found[1]).toContain('has 6405 solid things');
  });

  it('lets a mod use a voice from one it depends on', () => {
    expect(problemsWith({
      [MOD]: (m) => { m.dependencies = { 'brass-band': '^1.0.0' }; },
      [ITEM]: (i) => { i.stepSound = 'brass-band:kazoo'; },
    })).toEqual([]);
  });

  it('prefers its own sound to one of the same name in the game', () => {
    const result = readMod(example({
      [SOUNDS]: (s) => { s.voices[0].id = 'chime'; },
      [WORLD]: (w) => { w.sound.calls = [{ voice: 'chime', every: [5, 9], level: 0.1 }]; },
      [ITEM]: (i) => { i.stepSound = 'chime'; },
    }));
    expect(result.ok && result.value.items[0].stepSound).toBe('quiet-orchard:chime');
  });
});

/** Whatever the reader lets through must also build. */
function expectToStand({ worlds }: Mod) {
  for (const world of worlds) {
    const { land, plants, objects, atmosphere } = planWorld('x:y', world);
    for (const at of [-50, -20, 0, 20, 50]) expect(land.height(at, at / 2)).toBeTypeOf('number');
    const numbers = [
      land.height(3, -7), ...land.portal.position, land.terrain.size,
      ...plants.flatMap(({ items: all }) => all.flatMap(({ position, scale }) => [...position, scale])),
      ...objects.flatMap(({ position, middle, radius }) => [...position, middle, radius]),
      ...atmosphere.bodies!.flatMap(({ at }) => [...at]),
    ];
    expect(numbers.every(Number.isFinite)).toBe(true);
  }
}

describe('files from strangers', () => {
  it('cannot touch the prototype of anything', () => {
    const hostile = JSON.parse('{"__proto__": {"polluted": true}, "constructor": 1}');
    expect(problemsWith({ [ITEM]: (_, files) => files.set(ITEM, hostile) }).join()).toContain('unknown field "__proto__"');
    expect(({} as Json).polluted).toBeUndefined();
    expect(check(color, 'constructor', 'x').ok).toBe(false);
    expect(check(color, 'toString', 'x').ok).toBe(false);
  });

  it('never crash the reader, whatever is in them', () => {
    const junk: Json[] = [null, true, -1, 0, 1, 25, 360, Infinity, NaN, '', 'x'.repeat(1e5), [], [[]], {}, { length: 5 }, [null], { id: [] }];
    // Puts junk in place of every value in every file, one at a time.
    const visit = (file: string, path: (string | number)[], value: Json) => {
      for (const bad of junk) {
        const files = example();
        if (path.length === 0) files.set(file, bad);
        else path.slice(0, -1).reduce<Json>((at, key) => at[key], files.get(file))[path.at(-1)!] = bad;
        const result = readMod(files);
        if (!result.ok) expect(result.problems.length).toBeGreaterThan(0);
        else if (file === WORLD) expectToStand(result.value);
      }
      if (typeof value === 'object' && value !== null) {
        for (const key of Object.keys(value)) visit(file, [...path, key], value[key]);
      }
    };
    for (const [file, value] of example()) visit(file, [], value);
  }, 60_000);

  it('cannot bury the player in problems', () => {
    const many = Object.fromEntries(Array.from({ length: 5000 }, (_, index) => [`field-${index}`, 1]));
    expect(problemsWith({ [ITEM]: (_, files) => files.set(ITEM, many) }).length).toBeLessThanOrEqual(40);
    const [long] = problemsWith({ [ITEM]: (i) => { i.id = 'A'.repeat(1e5); } });
    expect(long.length).toBeLessThan(250);
  });

  it('keeps ordinary writing in any language', () => {
    expect(check(text(40), '  Café “Öst” — 梨の木  ', 'x')).toEqual({ ok: true, value: 'Café “Öst” — 梨の木' });
    expect(check(text(40), '   ', 'x').ok).toBe(false);
  });
});

describe('building a mod', () => {
  const host = new ExtensionHost();
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  afterEach(() => {
    host.deactivate('quiet-orchard');
    expect(errors).not.toHaveBeenCalled();
  });

  it('goes through the same door as the game’s own content, and leaves nothing behind', async () => {
    const before = [places, items, displays, voices, loops].map((registry) => registry.all().length);
    expect(host.activate(modExtension(readExample(), PERMISSION_NAMES))).toEqual({ state: 'active' });
    expect(await host.loadContent('quiet-orchard')).toEqual({ state: 'active' });

    expect(places.get('quiet-orchard:orchard')).toMatchObject({ kind: 'dimension', accent: '#f2c14e', revision: 1 });
    expect(places.all().at(-1)!.id).toBe('quiet-orchard:orchard');
    const definition = await loadPlace('quiet-orchard:orchard');
    expect(await loadPlace('quiet-orchard:orchard')).toBe(definition);
    expect(resolveArrival(definition, { by: 'portal', from: 'nexus' }).position[1]).toBeGreaterThan(1);
    expect(definition.waterLevel).toBe(0);

    const gear = createGear('quiet-orchard:pear');
    expect(gear.solid.getAttribute('position').count).toBeGreaterThan(0);
    gear.dispose();
    emblemGeometry('quiet-orchard:orchard').dispose();
    const hum = makeLoop('quiet-orchard:hive', 4000, () => 0.5);
    const steps = hum.map((sample, index) => Math.abs(sample - hum.at(index - 1)!));
    expect(steps[0], 'no click where it repeats').toBeLessThanOrEqual(Math.max(...steps.slice(1)));

    host.deactivate('quiet-orchard');
    expect([places, items, displays, voices, loops].map((registry) => registry.all().length)).toEqual(before);
  });

  it('does not start without everything it asks for', () => {
    expect(host.activate(modExtension(readExample(), ['worlds', 'sounds', 'script'])))
      .toEqual({ state: 'failed', reason: 'It needs your permission to: add things for your bag.' });
    expect(places.has('quiet-orchard:orchard')).toBe(false);
  });

  it('can register nothing beyond its permissions and its own name', () => {
    const scope = new Scope();
    const limited = limitContext(createContext('quiet-orchard', scope), ['sounds']);
    const silent = () => {};
    expect(() => limited.voices.register({ id: 'chime', play: silent })).toThrow('does not begin with');
    expect(() => limited.voices.register({ id: 'quiet-orchardist:x', play: silent })).toThrow('does not begin with');
    expect(() => limited.items.register({ ...items.get('lamp'), id: 'quiet-orchard:lamp' })).toThrow('"items" permission');
    expect(Object.keys(limited).sort()).toEqual(['additions', 'displays', 'id', 'items', 'loops', 'places', 'voices']);
    limited.voices.register({ id: 'quiet-orchard:ok', play: silent });
    scope.close();
    expect(voices.has('quiet-orchard:ok')).toBe(false);
  });
});

describe('a world made from data', () => {
  const [world] = readExample().worlds;
  const plan = planWorld('quiet-orchard:orchard', world);
  const { height, portal } = plan.land;

  it('lets explorers step out of the portal onto level ground', () => {
    const [x, y, z] = portal.position;
    const ahead = [x + Math.sin(portal.rotation) * 2.5, z + Math.cos(portal.rotation) * 2.5] as const;
    expect(height(...ahead)).toBeCloseTo(y, 1);
    expect(slopeAt(height, ...ahead)).toBeLessThan(0.1);
  });

  it('is the same every visit, and keeps plants on land, off paths and inside', () => {
    expect(planWorld('quiet-orchard:orchard', world).plants.map(({ items: all }) => all)).toEqual(plan.plants.map(({ items: all }) => all));
    for (const { items: all } of plan.plants) {
      expect(all.length).toBeGreaterThan(5);
      for (const { position: [x, , z] } of all) {
        expect(height(x, z)).toBeGreaterThan(world.water!.level);
        expect(plan.land.distanceToPath(x, z)).toBeGreaterThan(1.7);
        expect(Math.hypot(x, z)).toBeLessThanOrEqual(world.radius);
        expect(Math.hypot(x - 9, z + 8), 'clear of the press').toBeGreaterThan(1);
      }
    }
  });

  it('falls away into the sea, or rises into cliffs', () => {
    expect(height(world.radius + 12, 0)).toBeLessThan(-2);
    const walled = landscape({ ...world, water: undefined, ground: { ...world.ground, ridge: 16 } });
    expect(walled.height(world.radius + 12, 0)).toBeGreaterThan(8);
    expect(walled.seabed).toBeNull();
  });

  it('gives every solid part a collider, and lets explorers through rings', () => {
    const press = world.models.get('press')!;
    expect(hullsOf(press, { at: [9, 2, -8] })).toHaveLength(press.length - 1);
    // A trunk and a crown, each by itself, so the space under the branches stays open.
    expect(hullsOf(world.models.get('pear-tree')!, {})).toHaveLength(2);
  });
});

describe('what a shape costs', () => {
  it.each(SHAPES)('counts the facets of a %s', (shape) => {
    for (const sides of [3, 7, 12]) {
      const result = check(smallModel, [{ shape, size: [1, 1, 1], sides, color: 'stone' }], 'x');
      if (!result.ok) throw new Error(JSON.stringify(result.problems));
      const geometry = partGeometry(result.value[0], 1);
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      const facets = (geometry.index ?? geometry.getAttribute('position')).count / 3;
      expect(facets).toBeLessThanOrEqual(partFacets(result.value[0]));
      expect(facets).toBeGreaterThan(partFacets(result.value[0]) * 0.45);
      expect(min.y).toBeGreaterThan(-0.01);
      for (const edge of [max.x, max.y - 0.5, max.z, -min.x, -min.z]) expect(edge).toBeLessThan(0.51);
      geometry.dispose();
    }
  });

  it.each(Object.keys(PLANTS) as PlantName[])('counts the facets of a %s', (name) => {
    const geometry = plantFrom(name).geometry();
    const facets = geometry.getAttribute('position').count / 3;
    expect(facets).toBeLessThanOrEqual(PLANTS[name].facets);
    expect(facets).toBeGreaterThan(PLANTS[name].facets * 0.6);
    geometry.dispose();
  });
});
