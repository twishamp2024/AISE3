import { readFileSync } from 'node:fs';
import RAPIER from '@dimforge/rapier3d-compat';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { modelGeometry } from '@/modding/builders/model';
import { hullsOf, usable } from '@/modding/builders/things';
import { planWorld } from '@/modding/builders/world';
import { check, text } from '@/modding/format';
import { SHAPES, type ModelPart } from '@/modding/formats/model';
import { installMod } from '@/modding/library/library';
import { useModStore } from '@/modding/library/modStore';
import { openPackage, PACKAGE_LIMITS } from '@/modding/library/package';
import { PERMISSION_NAMES } from '@/modding/permissions';
import { runScript, SCRIPT_LIMITS, type ScriptServices } from '@/modding/sandbox/runScript';
import { HOME, places } from '@/systems/dimensions/catalogue';
import type { PlaceDefinition } from '@/systems/dimensions/place';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { rescueFrom } from '@/systems/dimensions/rescue';
import { EventBus } from '@/systems/extensions/events';
import { extensionHost } from '@/systems/extensions/extensionHost';
import { startMods } from '@/systems/extensions/mods';
import { useTravelStore } from '@/systems/portals/travelStore';
import { useMessageStore } from '@/systems/session/messageStore';
import { useSessionStore } from '@/systems/session/sessionStore';

/* What a mod can do to the game if its author is careless, or means harm. */

const stored = vi.hoisted(() => new Map<string, unknown>());
vi.mock('@/systems/save/database', () => ({
  readValue: async (key: string) => stored.get(key),
  readValues: async (prefix: string) => [...stored].filter(([key]) => key.startsWith(prefix)).map(([, value]) => value),
  writeValue: async (key: string, value: unknown) => void stored.set(key, structuredClone(value)),
  deleteValue: async (key: string) => void stored.delete(key),
}));

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const REFERENCE = readFileSync('docs/modding-api.md', 'utf8');
const EXAMPLE = Object.fromEntries([...REFERENCE.matchAll(/^```(?:json|js) (\S+)\n([\s\S]*?)^```/gm)].map(([, file, content]) => [file, content]));
const WORLD = 'quiet-orchard:orchard';

const withWorld = (change: (world: Json) => void) => {
  const world = JSON.parse(EXAMPLE['worlds/orchard.json']);
  change(world);
  return { ...EXAMPLE, 'worlds/orchard.json': JSON.stringify(world) };
};

const notes = new Map<string, string>();
beforeEach(() => {
  stored.clear();
  notes.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => notes.get(key) ?? null,
    setItem: (key: string, value: string) => void notes.set(key, value),
    removeItem: (key: string) => void notes.delete(key),
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
const OFFICIAL = extensionHost.active;
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const id of extensionHost.active) if (!OFFICIAL.includes(id)) extensionHost.deactivate(id);
  useModStore.setState({ mods: [], atStart: [] });
  useSessionStore.setState({ modsPaused: false, stopped: null, phase: 'title' });
  useTravelStore.getState().close();
});

describe('files made to waste time', () => {
  /** Generous, because other tests may be running. The point is that it is not minutes. */
  const SOON_MS = 1500;
  const timed = (files: Record<string, string>) => {
    const start = performance.now();
    const result = openPackage(files);
    expect(performance.now() - start).toBeLessThan(SOON_MS);
    return result;
  };
  const most = PACKAGE_LIMITS.characters - 20_000;

  it('are given up on after enough problems', () => {
    const fields = Array.from({ length: most / 14 }, (_, index) => `"modle${index}":1`).join();
    const result = timed({ ...EXAMPLE, 'worlds/orchard.json': `{${fields}}` });
    expect(result.ok ? 0 : result.problems.length).toBeGreaterThan(0);
    expect(result.ok ? 0 : result.problems.length).toBeLessThanOrEqual(40);
  });

  it('cannot hide in one long word, or in brackets inside brackets', () => {
    const long = 'a-'.repeat(most / 2);
    expect(timed(withWorld((world) => { world.objects[0].model = long; })).ok).toBe(false);
    expect(timed(withWorld((world) => { world.name = long; })).ok).toBe(false);
    expect(timed({ ...EXAMPLE, 'worlds/orchard.json': '['.repeat(most / 2) + ']'.repeat(most / 2) }).ok).toBe(false);
  });
});

it.each([
  ['nothing that can be seen', '​⁠'], ['a blank that is not a space', 'ㅤ'], ['a joiner with nothing to join', '‍'],
  ['hidden letters', 'Fen\u{e0041}'], ['a new line', 'Fen On.'], ['piled marks', `F${'́'.repeat(30)}en`],
])('a name cannot be %s', (_, name) => {
  expect(check(text(60), name, 'name').ok).toBe(false);
});

it('ordinary names from anywhere are fine', () => {
  for (const name of ['Ørsted’s Fen', 'می‌خواهم', 'क्षत्रिय', '👩‍🚀 ❤️', 'Phở', 'ถ้ำน้ำ']) expect(check(text(60), name, 'name').ok, name).toBe(true);
});

describe('worlds at the edge of what is allowed', () => {
  beforeAll(() => RAPIER.init());

  it('never give the physics engine a shape it refuses', () => {
    const SIZES = [0.01, 0.1, 24];
    const world = new RAPIER.World({ x: 0, y: -9, z: 0 });
    let refused = 0;
    let kept = 0;
    for (const shape of SHAPES) for (const w of SIZES) for (const h of SIZES) for (const d of SIZES) for (const taper of [0, 1]) for (const scale of [0.1, 5]) {
      const part: ModelPart = {
        shape, size: [w, h, d], at: [0, 0, 0], turn: [0, 0, 0], color: ['#ffffff', '#ffffff', '#ffffff'], sides: 3, taper, wear: 0.4, glows: false, solid: true,
      };
      for (const hull of hullsOf([part], { at: [40, 3, 40], rotate: [0, 20, 0], scale })) {
        if (!usable(hull, RAPIER)) {
          refused++;
          continue;
        }
        expect(() => world.createCollider(RAPIER.ColliderDesc.convexHull(hull)!)).not.toThrow();
        kept++;
      }
    }
    expect(refused).toBeGreaterThan(0);
    expect(kept).toBeGreaterThan(refused * 5);
    world.free();
  });

  /** Puts extreme numbers in a few places at once, the same ones every time. */
  function spoil(value: Json, random: () => number): Json {
    if (typeof value === 'number' && random() < 0.02) return [0, -1, 0.01, 0.1, 1, 3, 12, 30, 45, 360][Math.floor(random() * 10)];
    if (Array.isArray(value)) return value.map((each) => spoil(each, random));
    if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, spoil(each, random)]));
    return value;
  }

  it('can always be planned, if they pass the checks', () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
    let passed = 0;
    for (let attempt = 0; attempt < 1500; attempt++) {
      const world = spoil(JSON.parse(EXAMPLE['worlds/orchard.json']), random);
      const opened = openPackage({ ...EXAMPLE, 'worlds/orchard.json': JSON.stringify(world) });
      if (!opened.ok) continue;
      passed++;
      const plan = planWorld(WORLD, opened.value.worlds[0]);
      const numbers = [
        ...plan.land.portal.position, plan.land.portal.rotation, plan.land.height(0, 0), plan.land.height(40, -40),
        ...plan.objects.flatMap(({ position, radius, middle }) => [...position, radius, middle]),
        ...plan.plants.flatMap(({ items }) => items.flatMap(({ position, scale }) => [...position, scale].flat())),
      ];
      expect(numbers.every((each) => Number.isFinite(each)), JSON.stringify(world)).toBe(true);
      for (const parts of opened.value.worlds[0].models.values()) {
        const { solid, glow } = modelGeometry(parts);
        for (const geometry of [solid, glow]) expect(geometry?.getAttribute('position').array.every(Number.isFinite) ?? true).toBe(true);
      }
    }
    expect(passed).toBeGreaterThan(30);
  }, 60_000);
});

describe('a script that means harm', () => {
  function run() {
    const opened = openPackage(EXAMPLE);
    if (!opened.ok) throw new Error('The example is broken.');
    let receive: (data: unknown) => void = () => {};
    const close = vi.fn();
    const services = { saved: 'null', save: vi.fn(), say: vi.fn(), play: vi.fn(), complain: vi.fn(), stopped: vi.fn() } satisfies ScriptServices;
    const bus = new EventBus();
    const end = runScript(opened.value, { on: (name, handler) => void bus.on(name, handler) }, services, (_, to) => {
      receive = to;
      return { send: () => {}, close };
    });
    return { services, close, end, raw: (data: unknown) => receive(data), ask: (kind: string, value: unknown) => receive(JSON.stringify({ kind, value })) };
  }

  it('cannot cover the screen with messages', () => {
    vi.useFakeTimers();
    const script = run();
    for (let second = 0; second < 59; second++) {
      script.ask('pong', null);
      script.ask('say', `Buy now ${second}`);
      vi.advanceTimersByTime(1000);
    }
    expect(script.services.say).toHaveBeenCalledTimes(SCRIPT_LIMITS.saysPerMinute);
    vi.advanceTimersByTime(5000);
    script.ask('say', 'Hello again');
    expect(script.services.say).toHaveBeenLastCalledWith('Hello again');
    script.end();
  });

  it('cannot fill the console', () => {
    vi.useFakeTimers();
    const script = run();
    for (let i = 0; i < 500; i++) {
      script.ask('error', 'x'.repeat(5000));
      vi.advanceTimersByTime(50);
    }
    expect(script.services.complain).toHaveBeenCalledTimes(SCRIPT_LIMITS.complaints + 1);
    for (const [message] of script.services.complain.mock.calls) expect(message.length).toBeLessThanOrEqual(SCRIPT_LIMITS.complaint);
    script.end();
  });

  it('cannot make the game throw', () => {
    const odd = ['{"toString":1,"valueOf":1}', '[[[]]]', '{"__proto__":null}', '1e999', `${'['.repeat(15_000)}${']'.repeat(15_000)}`];
    for (const kind of ['say', 'play', 'save', 'error', 'broken', 'pong']) {
      for (const value of odd) {
        const script = run();
        expect(() => script.raw(`{"kind":"${kind}","value":${value}}`)).not.toThrow();
        script.end();
      }
    }
  });

  it('cannot save more than it may by sending what grows', () => {
    const script = run();
    script.raw(`{"kind":"save","value":"${'\ud800'.repeat(20_000)}"}`);
    expect(script.services.save).not.toHaveBeenCalled();
    expect(script.services.complain).toHaveBeenCalledOnce();
    script.end();
  });
});

describe('a world that breaks while it is shown', () => {
  const definition = (id: string) => ({ World: () => null, portals: [], name: id }) as unknown as PlaceDefinition;

  beforeEach(async () => {
    const files = { ...EXAMPLE };
    const manifest = JSON.parse(files['mod.json']);
    delete manifest.content.script;
    manifest.permissions = ['worlds', 'items', 'sounds'];
    await installMod({ ...files, 'mod.json': JSON.stringify(manifest) }, PERMISSION_NAMES);
    expect(await startMods()).toEqual(['quiet-orchard']);
  });

  it('sends the explorer home, and says which mod it was', async () => {
    usePlaceStore.getState().enter(WORLD, definition(WORLD), { by: 'start' });
    await rescueFrom(WORLD);
    expect(usePlaceStore.getState().current).toBe(HOME);
    expect(useMessageStore.getState().message?.text).toBe(`${places.get(WORLD).name} broke, so you are back in the Nexus.`);
    await vi.waitFor(() => expect(useModStore.getState().mods[0].reason).toMatch(/broke/));
  });

  it('ends a journey there somewhere else, and does not try again', async () => {
    const portal = { id: 'x', place: 'glade', placement: { position: [0, 0, 0], rotation: 0 } } as const;
    useTravelStore.setState({ phase: 'crossing', portal, selected: WORLD, loaded: definition(WORLD) });
    usePlaceStore.getState().enter(WORLD, definition(WORLD), { by: 'start' });
    await rescueFrom(WORLD);
    const { phase, selected, loaded } = useTravelStore.getState();
    expect([phase, selected]).toEqual(['crossing', HOME]);
    expect(loaded).not.toBeNull();
  });
});

describe('a mod that freezes the browser', () => {
  /** As after a reload, when nothing in memory is left. */
  async function nextStart() {
    vi.resetModules();
    const { startMods: start } = await import('@/systems/extensions/mods');
    const { useSessionStore: session } = await import('@/systems/session/sessionStore');
    const { usePlaceStore: place } = await import('@/systems/dimensions/placeStore');
    const safe = await import('@/systems/extensions/safeStart');
    const ids = await start();
    return { ids, paused: session.getState().modsPaused, place, safe };
  }
  const bells = {
    'mod.json': JSON.stringify({
      id: 'bells', name: 'Bells', version: '1.0.0', api: '*', description: 'A test.', permissions: ['sounds'], content: { sounds: ['s.json'] },
    }),
    's.json': JSON.stringify({ voices: [{ id: 'bell', tones: [{ decay: 1 }] }] }),
  };
  beforeEach(() => void stored.set('mod:bells', { id: 'bells', files: bells, enabled: true, granted: ['sounds'] }));

  it('is left out of the next start, once', async () => {
    expect(await nextStart()).toMatchObject({ ids: ['bells'], paused: false });
    // The page froze here, so nothing more was said.
    expect(await nextStart()).toMatchObject({ ids: [], paused: true });
    expect(await nextStart()).toMatchObject({ ids: ['bells'], paused: false });
  });

  it('is told apart from a page that was simply closed', async () => {
    (await nextStart()).safe.leave();
    expect(await nextStart()).toMatchObject({ ids: ['bells'], paused: false });
  });

  it('counts as safe once a place has run for a while, until the next place', async () => {
    const { place } = await nextStart();
    vi.useFakeTimers();
    place.getState().setReady(true);
    vi.advanceTimersByTime(5000);
    expect(notes.size).toBe(1);
    vi.advanceTimersByTime(6000);
    expect(notes.size).toBe(0);
    place.getState().setReady(false);
    expect(notes.size).toBe(1);
  });

  it('is left out after a crash too, even though the page closed properly', async () => {
    const { safe } = await nextStart();
    safe.crash();
    safe.leave();
    expect(await nextStart()).toMatchObject({ ids: [], paused: true });
  });

  it('changes nothing for those whose mods are all off', async () => {
    stored.set('mod:bells', { id: 'bells', files: bells, enabled: false, granted: [] });
    expect((await nextStart()).paused).toBe(false);
    expect(notes.size).toBe(0);
  });
});
