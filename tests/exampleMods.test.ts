import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { additionsTo } from '@/systems/dimensions/additions';
import { places } from '@/systems/dimensions/catalogue';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import { EventBus } from '@/systems/extensions/events';
import { extensionHost } from '@/systems/extensions/extensionHost';
import { startMods } from '@/systems/extensions/mods';
import { createGear, items } from '@/systems/inventory/equipment';
import { canBlock } from '@/modding/builders/addition';
import { planObjects } from '@/modding/builders/things';
import { planWorld } from '@/modding/builders/world';
import { installMod } from '@/modding/library/library';
import { openPackage } from '@/modding/library/package';
import type { Mod } from '@/modding/modPackage';

const stored = vi.hoisted(() => new Map<string, unknown>());
vi.mock('@/systems/save/database', () => ({
  readValue: async (key: string) => stored.get(key),
  readValues: async (prefix: string) => [...stored].filter(([key]) => key.startsWith(prefix)).sort().map(([, value]) => value),
  writeValue: async (key: string, value: unknown) => void stored.set(key, structuredClone(value)),
  deleteValue: async (key: string) => void stored.delete(key),
}));
// Node has no frames or workers. The scripts are tried below without them.
vi.mock('@/modding/sandbox/runScript', async (original) => ({ ...(await original()), runScript: () => () => {} }));

/** As a player would get it: the files of one folder, and nothing from the game. */
function read(name: string): Record<string, string> {
  const root = join('mods', name);
  const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  return Object.fromEntries(files.map((entry) => {
    const path = join(entry.parentPath, entry.name);
    return [relative(root, path), readFileSync(path, 'utf8')];
  }));
}

const NAMES = readdirSync('mods', { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);

function open(name: string): Mod {
  const opened = openPackage(read(name));
  if (!opened.ok) throw new Error(opened.problems.map(({ where, message }) => `${where}: ${message}`).join('\n'));
  return opened.value;
}

/** Runs a script with a stand-in for `mod`, outside any sandbox. Only for scripts in this repository. */
function perform(name: string, saved: unknown = null) {
  const { script, manifest: { id } } = open(name);
  const bus = new EventBus();
  const mod = {
    id, saved, on: (event: never, handler: never) => void bus.on(event, handler), say: vi.fn(), play: vi.fn(), save: vi.fn(),
  };
  new Function('mod', script!)(mod);
  return { ...mod, bus };
}

const OFFICIAL = extensionHost.active;
beforeEach(() => stored.clear());
afterEach(() => {
  for (const id of extensionHost.active) if (!OFFICIAL.includes(id)) extensionHost.deactivate(id);
});

describe.each(NAMES)('the example mod "%s"', (name) => {
  it('has nothing wrong in it, and is named after its folder', () => {
    expect(open(name).manifest.id).toBe(name);
  });

  it('lists every file it has', () => {
    const { content } = open(name).manifest;
    const listed = ['mod.json', ...content.worlds, ...content.additions, ...content.items, ...content.sounds, ...(content.script ? [content.script] : [])];
    expect(Object.keys(read(name)).sort()).toEqual(listed.sort());
  });
});

describe('the example mods', () => {
  it('install and start together, through the same door as any other mod', async () => {
    for (const name of NAMES) expect((await installMod(read(name), open(name).manifest.permissions)).ok).toBe(true);
    expect(await startMods()).toEqual([...NAMES].sort());
    expect(places.has('lamplit-fen:fen')).toBe(true);
    for (const item of ['lamplit-fen:firefly-jar', 'wandering-painter:paint-box']) {
      expect(items.has(item)).toBe(true);
      createGear(item).dispose();
    }
    expect(additionsTo('red-frontier').map(({ id }) => id)).toEqual(['wandering-painter:red-frontier']);

    extensionHost.deactivate('wandering-painter');
    expect(additionsTo('red-frontier')).toEqual([]);
  });
});

describe('the Lamplit Fen', () => {
  const [world] = open('lamplit-fen').worlds;
  const { land, objects } = planWorld('lamplit-fen:fen', world);

  it('has dry land at both ends of every boardwalk, and a step onto it that is easy', () => {
    const walks = world.objects.filter(({ model }) => model === 'boardwalk');
    expect(walks).toHaveLength(4);
    for (const { at: [x, z], above } of walks) {
      const deck = land.height(x, z) + above + 1.41;
      const length = Math.hypot(x, z);
      for (const along of [length - 6.3, length + 6.3]) {
        const ground = land.height((x / length) * along, (z / length) * along);
        expect(ground).toBeGreaterThan(0.3);
        expect(Math.abs(deck - ground)).toBeLessThan(0.4);
      }
    }
  });

  it('hangs every lantern from a post', () => {
    const posts = world.objects.filter(({ model }) => model === 'lamp-post');
    for (const { at } of world.lanterns) {
      expect(Math.min(...posts.map((post) => Math.hypot(post.at[0] - at[0], post.at[1] - at[1])))).toBeLessThan(0.8);
    }
  });

  it('keeps the way out of the portal open', () => {
    const [x, , z] = land.portal.position;
    for (const { position, radius, parts } of objects) {
      if (parts.length === world.models.get('reeds')!.length) continue;
      expect(Math.hypot(position[0] - x, position[2] - 2 - z) - Math.min(radius, 0.5)).toBeGreaterThan(1.5);
    }
  });

  it('answers once all four lanterns are lit, and remembers', () => {
    const fen = perform('lamplit-fen');
    const names = world.lanterns.map(({ id }) => `lamplit-fen:fen.${id}`);
    const touch = (id: string) => fen.bus.emit('object:used', { id, place: 'lamplit-fen:fen' });
    names.slice(0, 3).forEach(touch);
    touch(names[0]);
    touch(names[3]);
    expect(fen.say).not.toHaveBeenCalled();
    touch(names[0]);
    expect(fen.say).toHaveBeenCalledOnce();
    expect(fen.save).toHaveBeenCalledExactlyOnceWith({ answered: true });
    expect(open('lamplit-fen').voices.map(({ id }) => id)).toContain(fen.play.mock.calls[0][0]);
  });
});

describe('the Wandering Painter', () => {
  const { additions } = open('wandering-painter');

  it('leaves an easel in three worlds, where explorers can walk round it', async () => {
    expect(additions.map(({ world }) => world)).toEqual(['red-frontier', 'frozen-outpost', 'unknown-planet']);
    for (const data of additions) {
      const { height, portals } = await loadPlace(data.world);
      const planned = planObjects(`wandering-painter:${data.world}`, data, height!);
      for (const object of planned) {
        expect(Math.abs(height!(object.position[0] + 0.6, object.position[2]) - object.position[1]), data.world).toBeLessThan(0.35);
        expect(canBlock(object, portals, { position: [0, 0, 30] })).toBe(true);
      }
      expect(planned[0].read?.id).toBe(`wandering-painter:${data.world}.easel`);
    }
  });

  it('speaks after the first painting and the last, once each, across games', () => {
    const look = (game: ReturnType<typeof perform>, world: string) =>
      game.bus.emit('object:inspected', { id: `wandering-painter:${world}.easel`, place: world, title: '' });
    const first = perform('wandering-painter');
    look(first, 'red-frontier');
    look(first, 'red-frontier');
    look(first, 'frozen-outpost');
    expect(first.say).toHaveBeenCalledOnce();
    const next = perform('wandering-painter', first.save.mock.lastCall![0]);
    look(next, 'unknown-planet');
    expect(next.say).toHaveBeenCalledOnce();
    expect(next.say.mock.calls[0][0]).toContain('Each picture shows where the painter went next');
  });
});

describe('things added to a world that was built without them', () => {
  const portals = [{ position: [0, 0, 0] as const }];
  const thing = (x: number, radius = 1) => ({ position: [x, 0, 0] as const, radius });

  it('never block a portal, or the spot where an explorer appears', () => {
    expect(canBlock(thing(3.9), portals, { position: [20, 0, 0] })).toBe(false);
    expect(canBlock(thing(4.1), portals, { position: [20, 0, 0] })).toBe(true);
    expect(canBlock(thing(10), portals, { position: [11.5, 0, 0] })).toBe(false);
    expect(canBlock(thing(10), portals, { position: [12, 0, 0] })).toBe(true);
  });

  it('can be written as the reference shows', () => {
    const [, example] = /## Things for other worlds[^]*?```json\n([^]*?)```/.exec(readFileSync('docs/modding-api.md', 'utf8'))!;
    const files = { ...read('wandering-painter'), 'additions/red-frontier.json': example };
    expect(openPackage(files)).toMatchObject({ ok: true });
  });

  // Loosely typed on purpose, to put wrong things in.
  type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const addition = (change: (data: Json) => void) => {
    const files = read('wandering-painter');
    const data = JSON.parse(files['additions/red-frontier.json']);
    change(data);
    const opened = openPackage({ ...files, 'additions/red-frontier.json': JSON.stringify(data) });
    return opened.ok ? [] : opened.problems.map(({ message }) => message);
  };

  it.each([
    ['a world that does not exist', (d: Json) => { d.world = 'atlantis'; }, 'names a world that does not exist: "atlantis".'],
    ['a place for testing', (d: Json) => { d.world = 'glade'; }, 'names a world that does not exist: "glade".'],
    ['a world of a mod it does not need', (d: Json) => { d.world = 'lamplit-fen:fen'; }, 'belongs to the mod "lamplit-fen", which is not listed in "dependencies".'],
    ['the same world twice', (d: Json) => { d.world = 'frozen-outpost'; }, 'adds to "frozen-outpost" in two files. Put it all in one.'],
    ['nothing at all', (d: Json) => { d.objects = []; }, 'adds nothing. Give it "objects" or "finds".'],
    ['a model that is not there', (d: Json) => { d.objects[0].model = 'easle'; }, 'names a model that does not exist: "easle".'],
    ['the game’s own finds', (d: Json) => { d.finds = [{ item: 'lamp', at: [0, 0] }]; }, 'names an item that does not exist: "lamp".'],
    ['far too much', (d: Json) => { d.objects = Array.from({ length: 40 }, () => d.objects[0]); }, 'has 160 solid parts. The most to add to a world is 80.'],
  ])('are refused for %s', (_, change, message) => expect(addition(change)).toContain(message));
});
