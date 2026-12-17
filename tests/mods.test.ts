import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { voices } from '@/systems/audio/sounds';
import { additionsTo } from '@/systems/dimensions/additions';
import { places } from '@/systems/dimensions/catalogue';
import { EventBus } from '@/systems/extensions/events';
import { extensionHost } from '@/systems/extensions/extensionHost';
import { modOf } from '@/systems/extensions/ids';
import { startMods } from '@/systems/extensions/mods';
import { items } from '@/systems/inventory/equipment';
import { playerState } from '@/systems/player/playerState';
import { combined, parseModSave, shareOf } from '@/systems/save/modSave';
import { parseSave } from '@/systems/save/saveData';
import { installMod, parseInstalled, removeMod, setModEnabled } from '@/modding/library/library';
import { useModStore } from '@/modding/library/modStore';
import { planOrder } from '@/modding/library/order';
import { openPackage, PACKAGE_LIMITS } from '@/modding/library/package';
import { PERMISSION_NAMES } from '@/modding/permissions';
import { runScript, SCRIPT_LIMITS, type ScriptServices } from '@/modding/sandbox/runScript';

const stored = vi.hoisted(() => new Map<string, unknown>());
vi.mock('@/systems/save/database', () => ({
  readValue: async (key: string) => stored.get(key),
  readValues: async (prefix: string) => [...stored].filter(([key]) => key.startsWith(prefix)).sort().map(([, value]) => value),
  writeValue: async (key: string, value: unknown) => void stored.set(key, structuredClone(value)),
  deleteValue: async (key: string) => void stored.delete(key),
}));

const REFERENCE = readFileSync('docs/modding-api.md', 'utf8');
const EXAMPLE = Object.fromEntries([...REFERENCE.matchAll(/^```(?:json|js) (\S+)\n([\s\S]*?)^```/gm)].map(([, file, text]) => [file, text]));
const ORCHARD = 'quiet-orchard';
const WORLD = 'quiet-orchard:orchard';
const PEAR = 'quiet-orchard:pear';

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const STONES = JSON.parse(readFileSync('templates/my-find/additions/red-frontier.json', 'utf8'));
delete STONES.finds;

/** The example without its script, which needs a browser. */
function orchard(change: (manifest: Json) => void = () => {}) {
  const manifest = JSON.parse(EXAMPLE['mod.json']);
  delete manifest.content.script;
  manifest.permissions = ['worlds', 'items', 'sounds'];
  change(manifest);
  return { ...EXAMPLE, 'mod.json': JSON.stringify(manifest) };
}

/** A small mod of one sound, or of one item that uses a sound from elsewhere. */
function small(id: string, { dependencies = {}, uses, ...more }: { dependencies?: Record<string, string>; uses?: string; version?: string } = {}) {
  const item = { ...JSON.parse(EXAMPLE['items/pear.json']), stepSound: uses };
  return {
    'mod.json': JSON.stringify({
      id, name: `Mod ${id}`, version: '1.0.0', api: '*', description: 'A test.', dependencies,
      permissions: [uses ? 'items' : 'sounds'],
      content: uses ? { items: ['item.json'] } : { sounds: ['sound.json'] }, ...more,
    }),
    'item.json': JSON.stringify(item),
    'sound.json': JSON.stringify({ voices: [{ id: 'bell', tones: [{ decay: 1 }] }] }),
  };
}

async function install(files: Record<string, string>) {
  const result = await installMod(files, PERMISSION_NAMES);
  if (!result.ok) throw new Error(JSON.stringify(result.problems));
}

const stateOf = (id: string) => useModStore.getState().mods.find((mod) => mod.id === id);

const OFFICIAL = extensionHost.active;
beforeEach(() => {
  stored.clear();
  useModStore.setState({ mods: [] });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  for (const id of extensionHost.active) if (!OFFICIAL.includes(id)) extensionHost.deactivate(id);
  vi.restoreAllMocks();
});

describe('load order', () => {
  const mod = (id: string, dependencies: Record<string, string> = {}, version = '1.0.0') => ({
    id, name: id.toUpperCase(), version, dependencies: new Map(Object.entries(dependencies)), conflicts: new Map<string, string>(),
  });

  it('starts each mod after everything it depends on, whatever order they came in', () => {
    const mods = [mod('a', { c: '*' }), mod('b'), mod('c', { d: '^1.0.0' }), mod('d')];
    const expected = ['d', 'c', 'a', 'b'];
    expect(planOrder(mods).order).toEqual(expected);
    expect(planOrder([...mods].reverse()).order).toEqual(expected);
  });

  it.each([
    ['missing', [mod('a', { x: '*' })], 'It needs "x", which is not installed.'],
    ['switched off', [mod('a', { off: '*' })], 'It needs "off", which is switched off.'],
    ['the wrong version', [mod('a', { b: '^2.0.0' }), mod('b')], 'It needs version ^2.0.0 of B, but 1.0.0 is installed.'],
    ['itself', [mod('a', { a: '*' })], 'It needs itself.'],
  ])('explains a dependency that is %s', (_, mods, reason) => {
    const plan = planOrder(mods, new Map([['off', 'is switched off']]));
    expect(plan.blocked.get('a')).toBe(reason);
    expect(plan.order).not.toContain('a');
  });

  it('stops mods that need each other, and whatever needs those, but nothing else', () => {
    const plan = planOrder([mod('a', { b: '*' }), mod('b', { c: '*' }), mod('c', { a: '*' }), mod('d', { b: '*' }), mod('e')]);
    expect(plan.order).toEqual(['e']);
    for (const id of ['a', 'b', 'c']) expect(plan.blocked.get(id)).toContain('These need each other');
    expect(plan.blocked.get('d')).toBe('It needs B, which could not start.');
  });

  it('keeps apart mods that do not work together, however they were installed', () => {
    const rival = (id: string, conflicts: Record<string, string>) => ({ ...mod(id), conflicts: new Map(Object.entries(conflicts)) });
    const mods = [rival('a', { b: '^1.0.0', gone: '*' }), mod('b'), mod('c', { a: '*' }), rival('d', { b: '^2.0.0' })];
    for (const each of [mods, [...mods].reverse()]) {
      const plan = planOrder(each);
      expect(plan.order).toEqual(['b', 'd']);
      expect(plan.blocked.get('a')).toBe('It does not work with B. Switch one of them off.');
      expect(plan.blocked.get('c')).toBe('It needs A, which could not start.');
    }
    expect([...planOrder([rival('a', { b: '*' }), rival('b', { a: '*' })]).blocked.keys()]).toEqual(['a', 'b']);
  });

  it('never loses a mod, and never starts one too early', () => {
    const ids = [...'abcdefgh'];
    for (let seed = 0; seed < 400; seed++) {
      let state = seed * 7919 + 1;
      const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
      const mods = ids.map((id) => mod(id, Object.fromEntries(ids.filter(() => random() < 0.17).map((each) => [each, random() < 0.9 ? '*' : '^2.0.0']))));
      const { order, blocked } = planOrder(mods);
      expect([...order, ...blocked.keys()].sort()).toEqual(ids);
      for (const { id, dependencies } of mods) {
        const at = order.indexOf(id);
        if (at >= 0) for (const each of dependencies.keys()) expect(order.slice(0, at)).toContain(each);
      }
    }
  });
});

describe('packages', () => {
  it('opens the example', () => {
    expect(openPackage(EXAMPLE)).toMatchObject({ ok: true, value: { script: EXAMPLE['script.js'] } });
  });

  it('ignores files that cannot be part of a mod', () => {
    expect(openPackage({ ...EXAMPLE, '.vscode/settings.json': '// not JSON', 'README.md': 'Hello', '../up.json': '{' }).ok).toBe(true);
  });

  it.each([
    ['JSON that is broken', { ...EXAMPLE, 'items/pear.json': '{ "id": ' }, 'items/pear.json', 'is not valid JSON.'],
    ['a script that is not there', { ...EXAMPLE, 'script.js': undefined }, 'script.js', 'is listed in mod.json, but is not in the mod.'],
    ['too many files', Object.fromEntries(Array.from({ length: PACKAGE_LIMITS.files + 1 }, (_, i) => [`f${i}.json`, '{}'])), 'The mod', 'has 101 files.'],
    ['too much', { ...EXAMPLE, 'a.json': ' '.repeat(PACKAGE_LIMITS.characters) }, 'The mod', 'is too big.'],
  ])('refuses %s', (_, files, where, message) => {
    const usable = Object.fromEntries(Object.entries(files).filter(([, text]) => text !== undefined)) as Record<string, string>;
    expect(openPackage(usable)).toMatchObject({ ok: false, problems: [{ where, message: expect.stringContaining(message) }] });
  });

  it('wants permission for a script, and a script for the permission', () => {
    const without = orchard((manifest) => { manifest.content.script = 'script.js'; });
    expect(openPackage(without)).toMatchObject({ ok: false, problems: [{ message: expect.stringContaining('because the mod has a script') }] });
    const unused = orchard((manifest) => manifest.permissions.push('script'));
    expect(openPackage(unused)).toMatchObject({ ok: false, problems: [{ message: expect.stringContaining('the mod has no script') }] });
  });
});

describe('installed mods', () => {
  it('start with the game, and everything of theirs is there', async () => {
    await install(orchard());
    expect(await startMods()).toEqual([ORCHARD]);
    expect(places.has(WORLD) && items.has(PEAR) && voices.has('quiet-orchard:pear-bell')).toBe(true);
    expect(stateOf(ORCHARD)).toMatchObject({ state: 'running', name: 'The Quiet Orchard', version: '1.0.0', reason: null });
  });

  it('do not start when switched off, and come back when switched on', async () => {
    await install(orchard());
    await setModEnabled(ORCHARD, false);
    expect(await startMods()).toEqual([]);
    expect(stateOf(ORCHARD)?.state).toBe('off');
    await setModEnabled(ORCHARD, true);
    expect(await startMods()).toEqual([ORCHARD]);
  });

  it('are not stored if anything is wrong with them', async () => {
    expect((await installMod({ 'mod.json': '{}' }, [])).ok).toBe(false);
    expect(stored.size).toBe(0);
  });

  it('are given only what was agreed to', async () => {
    await installMod(orchard(), ['worlds', 'script']);
    expect(stored.get('mod:quiet-orchard')).toMatchObject({ granted: ['worlds'] });
    expect(await startMods()).toEqual([]);
    expect(stateOf(ORCHARD)?.reason).toContain('It needs your permission to');
    expect(places.has(WORLD)).toBe(false);
  });

  it('can use what their dependencies have', async () => {
    await install(small('user', { dependencies: { bells: '^1.0.0' }, uses: 'bells:bell' }));
    await install(small('bells'));
    expect(await startMods()).toEqual(['bells', 'user']);
    expect(items.get('user:pear').stepSound).toBe('bells:bell');
  });

  describe('that add to the world of an optional mod', () => {
    const visitor = (range = '^1.0.0', world = WORLD) => ({
      'mod.json': JSON.stringify({
        id: 'a-visitor', name: 'Visitor', version: '1.0.0', api: '*', description: 'A test.', permissions: ['additions'],
        optionalDependencies: { [ORCHARD]: range }, content: { additions: ['here.json', 'there.json'] },
      }),
      'here.json': JSON.stringify({ ...STONES, world: 'red-frontier' }),
      'there.json': JSON.stringify({ ...STONES, world }),
    });

    it('do so if it is there, although they start first', async () => {
      await install(visitor());
      await install(orchard());
      expect(await startMods()).toEqual(['a-visitor', ORCHARD]);
      expect(additionsTo(WORLD)).toHaveLength(1);
      expect(stateOf('a-visitor')?.reason).toBeNull();
    });

    it.each([
      ['is missing', async () => install(visitor())],
      ['is switched off', async () => { await install(visitor()); await install(orchard()); await setModEnabled(ORCHARD, false); }],
      ['is the wrong version', async () => { await install(visitor('^2.0.0')); await install(orchard()); }],
    ])('start without it if it %s', async (_, prepare) => {
      await prepare();
      expect(await startMods()).toContain('a-visitor');
      expect(additionsTo(WORLD)).toHaveLength(0);
      expect(additionsTo('red-frontier')).toHaveLength(1);
      expect(stateOf('a-visitor')?.reason).toBeNull();
    });

    it('say so if it has no such world', async () => {
      await install(visitor('*', `${ORCHARD}:attic`));
      await install(orchard());
      expect(await startMods()).toContain('a-visitor');
      expect(stateOf('a-visitor')?.reason).toBe(`It adds to the world "${ORCHARD}:attic", which does not exist.`);
    });
  });

  it('can only name another mod once, never themselves, and use nothing but worlds from optional ones', () => {
    const told = (files: Record<string, string>) => {
      const opened = openPackage(files);
      return opened.ok ? [] : opened.problems.map(({ where, message }) => `${where} ${message}`);
    };
    expect(told(orchard((m) => { m.dependencies = { bells: '*' }; m.conflicts = { bells: '*', [ORCHARD]: '*' }; }))).toEqual([
      'mod.json.conflicts names "bells", which is in "dependencies" too. Use one of them.',
      'mod.json.conflicts names this mod itself.',
    ]);
    const user = small('user', { uses: 'bells:bell' });
    const manifest = { ...JSON.parse(user['mod.json']), optionalDependencies: { bells: '*' } };
    expect(told({ ...user, 'mod.json': JSON.stringify(manifest) }))
      .toEqual(['item.json.stepSound belongs to the mod "bells", which is optional. Only the "world" of an addition can.']);
  });

  it('do not start if a dependency lacks what they use', async () => {
    await install(small('user', { dependencies: { bells: '^1.0.0' }, uses: 'bells:gong' }));
    await install(small('bells'));
    expect(await startMods()).toEqual(['bells']);
    expect(stateOf('user')?.reason).toBe('It uses the voice "bells:gong", which does not exist.');
  });

  it('fail alone, with whatever needs them, and leave nothing behind', async () => {
    await install(small('bells'));
    await install(small('fine'));
    await install(small('user', { dependencies: { bells: '*' }, uses: 'bells:bell' }));
    // Something nobody foresaw, halfway through registering.
    const undo = voices.register('test', { id: 'bells:bell' } as never);
    expect(await startMods()).toEqual(['fine']);
    undo();
    expect(stateOf('bells')?.state).toBe('failed');
    expect(stateOf('user')?.reason).toBe('It needs Mod bells, which could not start.');
    expect(extensionHost.active).toEqual([...OFFICIAL, 'fine']);
    expect(voices.has('bells:bell')).toBe(false);
  });

  it('cannot take the name of something that comes with the game', async () => {
    await install(small('nexus'));
    expect(await startMods()).toEqual([]);
    expect(stateOf('nexus')?.reason).toContain('already active');
  });

  it('survive damage to what is stored', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await install(small('fine'));
    await install(small('spoilt'));
    stored.set('mod:a', 'nonsense');
    stored.set('mod:b', { id: '../b', files: {} });
    stored.set('mod:c', { id: 'c', files: { 'mod.json': 4 } });
    stored.set('mod:spoilt', { ...(stored.get('mod:spoilt') as object), files: { 'mod.json': '{' } });
    stored.set('mod:other', { ...(stored.get('mod:fine') as object), id: 'other' });
    expect(await startMods()).toEqual(['fine']);
    expect(stateOf('spoilt')).toMatchObject({ state: 'failed', problems: [{ where: 'mod.json' }] });
    expect(stateOf('other')).toMatchObject({ state: 'failed', problems: [{ where: 'mod.json.id' }] });
  });

  it('trust nothing stored beyond what is known', () => {
    expect(parseInstalled({ id: 'a', files: {}, enabled: 'yes', granted: ['worlds', 'everything'] }))
      .toEqual({ id: 'a', files: {}, enabled: false, granted: ['worlds'] });
  });

  it('leave what was found when removed, unless told to forget it', async () => {
    await install(orchard());
    stored.set('mod-save:quiet-orchard', {});
    stored.set('mod-data:quiet-orchard', '1');
    await removeMod(ORCHARD);
    expect([...stored.keys()]).toEqual(['mod-save:quiet-orchard', 'mod-data:quiet-orchard']);
    await removeMod(ORCHARD, { forget: true });
    expect(stored.size).toBe(0);
  });
});

describe('saves', () => {
  const entry = (place: string, id: string) => ({ id: `${place}.${id}`, place, title: id, text: ['Words.'] });
  const progress = {
    visited: ['nexus', WORLD, 'red-frontier'],
    journal: [entry('red-frontier', 'well'), entry(WORLD, 'press')],
    bag: { found: ['lamp', PEAR], inUse: [PEAR] },
  };

  /** Plays for a moment in a fresh copy of the save system, and returns it to load with. */
  async function play(place: string, mods: string[]) {
    vi.resetModules();
    const fresh = await import('@/systems/save/saveGame');
    const session = (await import('@/systems/session/sessionStore')).useSessionStore;
    const { activateOfficialExtensions } = await import('@/systems/extensions/official');
    activateOfficialExtensions();
    if (mods.length) {
      const { places: freshPlaces } = await import('@/systems/dimensions/catalogue');
      freshPlaces.register(ORCHARD, { ...places.get('red-frontier'), id: WORLD, revision: 3 });
    }
    const loaded = { found: await fresh.loadGame(), mods: await fresh.loadModProgress(mods) };
    const save = async () => {
      (await import('@/systems/dimensions/placeStore')).usePlaceStore.setState({ current: place, ready: true, visited: progress.visited });
      (await import('@/systems/journal/journalStore')).useJournalStore.setState({ entries: progress.journal });
      (await import('@/systems/inventory/bagStore')).useBagStore.setState(progress.bag);
      const { playerState: player } = await import('@/systems/player/playerState');
      player.grounded = true;
      Object.assign(player.position, { x: 1, y: 2, z: 3 });
      vi.stubGlobal('window', { setInterval: () => 0, clearInterval: () => {} });
      vi.stubGlobal('document', { addEventListener: () => {}, removeEventListener: () => {} });
      const stop = fresh.startAutosave();
      session.setState({ phase: 'exploring' });
      session.setState({ phase: 'paused' });
      await vi.waitFor(() => expect(stored.has('autosave')).toBe(true));
      await new Promise((resolve) => setTimeout(resolve, 5));
      stop();
      vi.unstubAllGlobals();
    };
    return { ...loaded, save };
  }

  it('knows whose everything is', () => {
    expect([modOf('lamp'), modOf(PEAR), modOf('red-frontier.well')]).toEqual([null, ORCHARD, null]);
  });

  it('never mention a mod in the main save, and keep its part by itself', async () => {
    const game = await play(WORLD, [ORCHARD]);
    await game.save();
    expect(JSON.stringify(stored.get('autosave'))).not.toContain('orchard');
    expect(stored.get('autosave')).toMatchObject({ visited: ['nexus', 'red-frontier'], bag: { found: ['lamp'], inUse: [] } });
    expect(stored.get('mod-save:quiet-orchard')).toEqual({
      version: 1, visited: [WORLD], journal: [progress.journal[1]], bag: { found: [PEAR], inUse: [PEAR] },
    });
  });

  it('bring the explorer back to a mod’s world, with everything', async () => {
    await (await play(WORLD, [ORCHARD])).save();
    const { found, mods } = await play(WORLD, [ORCHARD]);
    expect(mods.away).toEqual({ place: WORLD, revision: 3, pose: { position: [1, 2.05, 3], heading: playerState.heading } });
    const all = combined([found!, ...mods.saves]);
    expect([...all.visited].sort()).toEqual([...progress.visited].sort());
    expect(all.journal).toHaveLength(2);
    expect(all.bag).toEqual({ found: ['lamp', PEAR], inUse: [PEAR] });
  });

  it('go back to the game’s own world when the mod is gone, and keep the mod’s part for later', async () => {
    await (await play('red-frontier', [ORCHARD])).save();
    await (await play(WORLD, [ORCHARD])).save();
    const kept = structuredClone(stored.get('mod-save:quiet-orchard'));
    const without = await play('red-frontier', []);
    expect(without.mods).toEqual({ saves: [], away: null });
    expect(without.found).toMatchObject({ place: 'red-frontier', pose: { position: [1, 2.05, 3] } });
    await without.save();
    expect(stored.get('mod-save:quiet-orchard')).toEqual(kept);
    expect(stored.get('mod-whereabouts')).toBeNull();
  });

  it('begin at the Nexus if the explorer has only ever stood in a mod’s world', async () => {
    await (await play(WORLD, [ORCHARD])).save();
    expect(parseSave(stored.get('autosave'))).toMatchObject({ place: 'nexus', pose: null });
  });

  it('put aside what cannot be read', async () => {
    stored.set('mod-save:quiet-orchard', { version: 9 });
    expect((await play(WORLD, [ORCHARD])).mods.saves).toEqual([]);
    expect(stored.get('mod-unreadable:quiet-orchard')).toEqual({ version: 9 });
  });

  it('count something a mod added to one of the game’s worlds as the mod’s', () => {
    const added = { id: 'quiet-orchard:red-frontier.easel', place: 'red-frontier', title: 'A painting', text: ['Snow.'] };
    const both = { ...progress, journal: [progress.journal[0], added] };
    expect(shareOf(null, both).journal).toEqual([progress.journal[0]]);
    expect(parseModSave(ORCHARD, { version: 1, ...shareOf(ORCHARD, both) })?.journal).toEqual([added]);
  });

  it('let a mod keep only what is its own', () => {
    expect(parseModSave('other', { version: 1, ...progress })).toEqual({
      version: 1, visited: [], journal: [], bag: { found: [], inUse: [] },
    });
  });

  it('are the same as ever without mods', async () => {
    await (await play('red-frontier', [])).save();
    expect([...stored.keys()]).toEqual(['autosave']);
    expect(Object.keys(stored.get('autosave') as object).sort()).toEqual(['bag', 'journal', 'place', 'pose', 'revision', 'version', 'visited']);
  });
});

describe('scripts', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function run() {
    const opened = openPackage(EXAMPLE);
    if (!opened.ok) throw new Error('The example is broken.');
    const bus = new EventBus();
    const sent: Json[] = [];
    let receive: (data: unknown) => void = () => {};
    const sandbox = { send: (text: string) => void sent.push(JSON.parse(text)), close: vi.fn() };
    const services = {
      saved: '{"visits":1}', save: vi.fn(), say: vi.fn(), play: vi.fn(), complain: vi.fn(), stopped: vi.fn(),
    } satisfies ScriptServices;
    const open = vi.fn((_: unknown, to: typeof receive) => {
      receive = to;
      return sandbox;
    });
    const undo = voices.register('test', { id: 'quiet-orchard:pear-bell' } as never);
    const end = runScript(opened.value, { on: (name, handler) => void bus.on(name, handler) }, services, open);
    return {
      bus, sent, sandbox, services, open, end, undo,
      ask: (kind: unknown, value?: unknown) => receive(JSON.stringify({ kind, value })),
      raw: (data: unknown) => receive(data),
    };
  }
  let script: ReturnType<typeof run>;
  beforeEach(() => void (script = run()));
  afterEach(() => {
    script.end();
    script.undo();
  });

  it('are given their code and what they saved, and told what happens', () => {
    expect(script.open.mock.calls[0][0]).toEqual({ id: ORCHARD, code: EXAMPLE['script.js'], saved: '{"visits":1}' });
    script.bus.emit('item:found', { item: PEAR, place: WORLD });
    expect(script.sent).toEqual([{ event: 'item:found', detail: { item: PEAR, place: WORLD } }]);
  });

  it('can say, play and save', () => {
    script.ask('say', ' Hello. ');
    script.ask('play', 'pear-bell');
    vi.advanceTimersByTime(200);
    script.ask('play', 'songbird');
    script.ask('save', { visits: 2 });
    expect(script.services.say).toHaveBeenCalledExactlyOnceWith('Hello.');
    expect(script.services.play.mock.calls).toEqual([['quiet-orchard:pear-bell'], ['songbird']]);
    expect(script.services.save).toHaveBeenCalledExactlyOnceWith('{"visits":2}');
  });

  it.each([
    ['too long', 'say', 'x'.repeat(SCRIPT_LIMITS.say + 1)], ['not text', 'say', { toString: 1 }], ['hidden characters', 'say', 'a‮b'],
    ['an unknown voice', 'play', 'gong'], ['a voice of a mod it does not need', 'play', 'bells:bell'], ['no voice', 'play', null],
  ])('are refused something that is %s, and carry on', (_, kind, value) => {
    script.ask(kind, value);
    expect(script.services.complain).toHaveBeenCalledOnce();
    expect(script.services.say).not.toHaveBeenCalled();
    expect(script.services.play).not.toHaveBeenCalled();
    expect(script.sandbox.close).not.toHaveBeenCalled();
  });

  it('get nowhere with nonsense', () => {
    for (const data of [null, 4, {}, 'x', '4', 'null', '[]', '{"kind":"eval","value":"1"}', '{"kind":{"a":1}}', '{"__proto__":{"kind":"say"}}']) script.raw(data);
    script.raw(`{"kind":"say","value":"${'x'.repeat(SCRIPT_LIMITS.message)}"}`);
    expect(script.services.say).not.toHaveBeenCalled();
    expect(script.services.save).not.toHaveBeenCalled();
    expect(script.sandbox.close).not.toHaveBeenCalled();
  });

  it('are stopped if they flood the game, and nothing after that counts', () => {
    for (let i = 0; i <= SCRIPT_LIMITS.messagesPerSecond + 50; i++) script.ask('save', i);
    expect(script.services.save).toHaveBeenCalledTimes(SCRIPT_LIMITS.messagesPerSecond);
    expect(script.sandbox.close).toHaveBeenCalledOnce();
    expect(script.services.stopped).toHaveBeenCalledOnce();
    script.bus.emit('photo:taken', { place: WORLD });
    expect(script.sent).toEqual([]);
  });

  it('are stopped when they no longer answer, but not while they do', () => {
    for (let i = 0; i < 20; i++) {
      vi.advanceTimersByTime(SCRIPT_LIMITS.ping * 1000);
      script.ask('pong');
    }
    expect(script.services.stopped).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SCRIPT_LIMITS.ping * 1000 * (SCRIPT_LIMITS.misses + 1));
    expect(script.services.stopped).toHaveBeenCalledExactlyOnceWith('Its script was stopped, because it no longer answered.');
    expect(script.sandbox.close).toHaveBeenCalledOnce();
  });

  it('report mistakes, and stop only if they could not start', () => {
    script.ask('error', 'TypeError');
    expect(script.sandbox.close).not.toHaveBeenCalled();
    script.ask('broken', 'SyntaxError');
    expect(script.services.complain).toHaveBeenCalledTimes(2);
    expect(script.services.stopped).toHaveBeenCalledOnce();
  });

  it('end quietly with the mod', () => {
    script.end();
    script.end();
    vi.advanceTimersByTime(100_000);
    expect(script.sandbox.close).toHaveBeenCalledOnce();
    expect(script.services.stopped).not.toHaveBeenCalled();
  });
});
