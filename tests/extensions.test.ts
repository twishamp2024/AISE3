import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dimensions, isPlaceId, places, RING_WORLDS, type PlaceRegistration } from '@/systems/dimensions/catalogue';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { loops, voices } from '@/systems/audio/sounds';
import { EventBus, gameEvents } from '@/systems/extensions/events';
import type { Extension, RegisterContent } from '@/systems/extensions/extension';
import { ExtensionHost, extensionHost } from '@/systems/extensions/extensionHost';
import { Registry } from '@/systems/extensions/registry';
import { Scope } from '@/systems/extensions/scope';
import { input } from '@/systems/input/inputManager';
import { createGear, items, type ItemRegistration } from '@/systems/inventory/equipment';
import { journalPages } from '@/systems/journal/journalPages';
import { destinationsFrom } from '@/systems/portals/destinations';
import { displays } from '@/systems/portals/displays';
import { emblemGeometry } from '@/systems/portals/emblems';
import { isPanelOpen } from '@/systems/session/control';
import { panels, usePanelStore, type PanelRegistration } from '@/systems/session/panelStore';
import { parseSave, SAVE_VERSION } from '@/systems/save/saveData';
import { WONDERS } from '@/world/iron-district/transport/destinations';

const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
beforeEach(() => errors.mockClear());

const orchard: PlaceRegistration = {
  id: 'orchard', kind: 'dimension', order: 10, revision: 3,
  name: 'The Orchard', description: 'Rows of quiet trees.', accent: '#ffaacc',
  load: () => places.get('red-frontier').load(),
};

const extension = (id: string, activate: Extension['activate']): Extension => ({
  manifest: { id, name: id, version: '1.0.0' }, activate,
});

describe('a registry', () => {
  it('keeps its own order, whatever order things arrive in', () => {
    const list = new Registry<{ id: string; order?: number }>('thing');
    for (const thing of [{ id: 'c', order: 2 }, { id: 'b', order: 1 }, { id: 'a', order: 2 }, { id: 'd' }]) {
      list.register('test', thing);
    }
    expect(list.all().map(({ id }) => id)).toEqual(['d', 'b', 'a', 'c']);
    expect(list.all()).toBe(list.all());
  });

  it('refuses an id that is taken, and says who has it', () => {
    const list = new Registry('thing');
    const first = { id: 'a' };
    list.register('first', first);
    expect(() => list.register('second', { id: 'a' })).toThrow('The thing "a" is already registered by "first".');
    expect(list.get('a')).toBe(first);
    expect(list.ownerOf('a')).toBe('first');
  });

  it('only ever removes what was added', () => {
    const list = new Registry('thing');
    const remove = list.register('first', { id: 'a' });
    remove();
    list.register('second', { id: 'a' });
    remove();
    expect(list.ownerOf('a')).toBe('second');
  });

  it('is clear about things that do not exist', () => {
    expect(() => new Registry('thing').get('a')).toThrow('There is no thing called "a".');
  });
});

describe('a scope', () => {
  it('undoes everything, newest first, even if some of it fails', () => {
    const scope = new Scope();
    const undone: number[] = [];
    scope.add(() => undone.push(1));
    scope.add(() => {
      throw new Error('stuck');
    });
    scope.add(() => undone.push(3));
    expect(scope.close()).toEqual([new Error('stuck')]);
    expect(undone).toEqual([3, 1]);
    expect(scope.close()).toEqual([]);
  });

  it('undoes anything added too late at once', () => {
    const scope = new Scope();
    scope.close();
    const cleanup = vi.fn();
    scope.add(cleanup);
    expect(cleanup).toHaveBeenCalledOnce();
  });
});

describe('events', () => {
  it('reach every listener, even if one fails', () => {
    const bus = new EventBus();
    const heard = vi.fn();
    bus.on('photo:taken', () => {
      throw new Error('broken listener');
    });
    bus.on('photo:taken', heard);
    expect(() => bus.emit('photo:taken', { place: 'nexus' })).not.toThrow();
    expect(heard).toHaveBeenCalledWith({ place: 'nexus' });
    expect(errors).toHaveBeenCalledOnce();
  });

  it('stop when a listener is removed, even part-way through', () => {
    const bus = new EventBus();
    const heard = vi.fn();
    const stop = bus.on('photo:taken', () => {
      heard();
      stop();
    });
    bus.emit('photo:taken', { place: 'nexus' });
    bus.emit('photo:taken', { place: 'nexus' });
    expect(heard).toHaveBeenCalledOnce();
  });

  it('follow the explorer from place to place', async () => {
    const heard: string[] = [];
    const stops = [
      gameEvents.on('place:entered', ({ place }) => heard.push(`entered ${place}`)),
      gameEvents.on('place:left', ({ place }) => heard.push(`left ${place}`)),
    ];
    const definition = await loadPlace('red-frontier');
    const { enter, setReady } = usePlaceStore.getState();
    enter('nexus', definition, { by: 'start' });
    expect(heard).toEqual([]);
    setReady(true);
    setReady(true);
    enter('red-frontier', definition, { by: 'portal', from: 'nexus' });
    usePlaceStore.getState().setReady(true);
    expect(heard).toEqual(['entered nexus', 'left nexus', 'entered red-frontier']);
    stops.forEach((stop) => stop());
    usePlaceStore.setState(usePlaceStore.getInitialState());
  });
});

describe('the extension host', () => {
  it.each([
    ['an id with capitals', { id: 'My-Mod', name: 'A', version: '1.0.0' }],
    ['an empty id', { id: '', name: 'A', version: '1.0.0' }],
    ['an id that looks like a path', { id: '../a', name: 'A', version: '1.0.0' }],
    ['no name', { id: 'a', name: ' ', version: '1.0.0' }],
    ['a short version', { id: 'a', name: 'A', version: '1.0' }],
  ])('refuses %s', (_, manifest) => {
    const activate = vi.fn();
    expect(new ExtensionHost().activate({ manifest, activate }).state).toBe('failed');
    expect(activate).not.toHaveBeenCalled();
  });

  it('refuses a second extension with the same id', () => {
    const host = new ExtensionHost();
    expect(host.activate(extension('a', () => {}))).toEqual({ state: 'active' });
    expect(host.activate(extension('a', () => {}))).toEqual({
      state: 'failed', reason: 'An extension with the id "a" is already active.',
    });
  });

  it('undoes everything when an extension stops', () => {
    const host = new ExtensionHost();
    const heard = vi.fn();
    const cleanup = vi.fn();
    host.activate(extension('trees', (context) => {
      context.places.register(orchard);
      context.events.on('photo:taken', heard);
      context.onShutdown(cleanup);
    }));
    expect(places.ownerOf('orchard')).toBe('trees');

    host.deactivate('trees');
    gameEvents.emit('photo:taken', { place: 'nexus' });
    expect(host.isActive('trees')).toBe(false);
    expect(places.has('orchard')).toBe(false);
    expect(heard).not.toHaveBeenCalled();
    expect(cleanup).toHaveBeenCalledOnce();
  });

  it('leaves nothing behind when an extension fails part-way, and carries on', () => {
    const host = new ExtensionHost();
    const broken = extension('broken', (context) => {
      context.places.register(orchard);
      throw new Error('It went wrong.');
    });
    expect(host.activate(broken)).toEqual({ state: 'failed', reason: 'It went wrong.' });
    expect(places.has('orchard')).toBe(false);
    expect(host.isActive('broken')).toBe(false);
    expect(host.activate(extension('fine', () => {})).state).toBe('active');
  });

  it('never lets an extension replace a place that belongs to another', () => {
    const status = new ExtensionHost().activate(
      extension('thief', (context) => context.places.register({ ...orchard, id: 'nexus' })),
    );
    expect(status).toEqual({ state: 'failed', reason: 'The place "nexus" is already registered by "nexus".' });
    expect(places.get('nexus').name).toBe('The Nexus');
  });
});

const map: PanelRegistration = { id: 'map', name: 'your map', key: { code: 'KeyN', label: 'N' }, Panel: () => null };
const shell: ItemRegistration = {
  id: 'shell', name: 'Shell', does: 'Hums.', prompt: 'Pick up the shell', text: ['It hums.'],
  model: () => ({ solid: emblemGeometry('glade') }), effects: ['light'],
};
const withContent = (id: string, register: RegisterContent, activate: Extension['activate'] = () => {}): Extension => ({
  ...extension(id, activate), content: async () => ({ default: register }),
});

describe('content', () => {
  it('arrives in its own time, once, and leaves with its extension', async () => {
    const host = new ExtensionHost();
    const register = vi.fn<RegisterContent>((context) => {
      context.items.register(shell);
      context.displays.register({ id: 'orchard', emblem: () => [] });
      context.voices.register({ id: 'hum', play: () => {} });
      context.loops.register({ id: 'sea', make: () => new Float32Array(4) });
    });
    host.activate(withContent('beach', register));
    expect(items.has('shell')).toBe(false);
    await Promise.all([host.loadContent('beach'), host.loadContent('beach')]);
    expect(register).toHaveBeenCalledOnce();
    expect(items.ownerOf('shell')).toBe('beach');
    createGear('shell').dispose();

    host.deactivate('beach');
    expect([items.has('shell'), displays.has('orchard'), voices.has('hum'), loops.has('sea')]).toEqual([false, false, false, false]);
  });

  it('can fail without taking its world away', async () => {
    const host = new ExtensionHost();
    const broken: RegisterContent = (context) => {
      context.items.register(shell);
      throw new Error('No model.');
    };
    host.activate(withContent('beach', broken, (context) => context.places.register(orchard)));
    expect(await host.loadContent('beach')).toEqual({ state: 'failed', reason: 'No model.' });
    expect(items.has('shell')).toBe(false);
    expect(places.has('orchard')).toBe(true);
    host.deactivate('beach');
    expect(places.has('orchard')).toBe(false);
  });

  it('can fail to download', async () => {
    const host = new ExtensionHost();
    host.activate({ ...extension('beach', () => {}), content: () => Promise.reject(new Error('Offline.')) });
    expect(await host.loadContent('beach')).toEqual({ state: 'failed', reason: 'Offline.' });
  });

  it('is ignored if its extension has stopped by the time it arrives', async () => {
    const host = new ExtensionHost();
    const register = vi.fn();
    host.activate(withContent('beach', register));
    const loading = host.loadContent('beach');
    host.deactivate('beach');
    expect((await loading).state).toBe('failed');
    expect(register).not.toHaveBeenCalled();
  });
});

describe('a panel', () => {
  it('brings its own key, and gives both back', () => {
    const host = new ExtensionHost();
    host.activate(extension('maps', (context) => context.panels.register(map)));
    expect(panels.all().map(({ id }) => id)).toContain('map');
    expect(() => input.claimKey('KeyN')).toThrow('already in use');
    usePanelStore.getState().setOpen('map');
    host.deactivate('maps');
    expect(isPanelOpen()).toBe(false);
    expect(panels.has('map')).toBe(false);
    input.claimKey('KeyN')();
  });

  it.each([['the game', 'KeyW'], ['another panel', 'KeyJ']])('cannot take a key from %s', (_, code) => {
    const status = new ExtensionHost().activate(
      extension('maps', (context) => context.panels.register({ ...map, key: { code, label: '?' } })),
    );
    expect(status).toEqual({ state: 'failed', reason: `The key "${code}" is already in use.` });
    expect(panels.has('map')).toBe(false);
  });

  it('gives its key back if its id is taken', () => {
    const status = new ExtensionHost().activate(
      extension('maps', (context) => context.panels.register({ ...map, id: 'journal' })),
    );
    expect(status.state).toBe('failed');
    input.claimKey('KeyN')();
  });
});

describe('what comes with the game', () => {
  const OFFICIAL = ['nexus', ...RING_WORLDS, 'undermere', 'glade'];
  /** The places the factory reaches, all from the one Seven Wonders extension, in code order. */
  const SITES = WONDERS.map(({ place }) => place);

  it('is registered by extensions, in its usual order', () => {
    expect(places.all().map(({ id }) => id)).toEqual([...OFFICIAL, ...SITES]);
    expect(dimensions().map(({ id }) => id)).toEqual([...RING_WORLDS]);
    for (const id of OFFICIAL) {
      expect(extensionHost.isActive(id)).toBe(true);
      expect(places.ownerOf(id)).toBe(id);
    }
    expect(extensionHost.isActive('wonders')).toBe(true);
    for (const id of SITES) expect(places.ownerOf(id)).toBe('wonders');
  });

  it('brings an emblem for every place, and a display for every ring world', () => {
    expect(displays.all().map(({ id }) => id).sort()).toEqual([...OFFICIAL].sort());
    for (const id of RING_WORLDS) expect(displays.get(id).nexus, id).toBeDefined();
  });

  it('only gives items sounds that exist', () => {
    for (const { stepSound } of items.all()) if (stepSound) expect(voices.has(stepSound)).toBe(true);
  });

  it('keeps the revisions that saved games rely on', () => {
    expect(places.all().map(({ revision = 0 }) => revision)).toEqual([0, 0, 1, 1, 1, 1, 0, 0, ...SITES.map(() => 0)]);
  });
});

describe('a new dimension', () => {
  const host = new ExtensionHost();
  beforeEach(() => void host.activate(extension('trees', (context) => context.places.register(orchard))));
  afterEach(() => host.deactivate('trees'));

  const save = {
    version: SAVE_VERSION, place: 'orchard', revision: 3, pose: { position: [1, 2, 3], heading: 0 },
    visited: ['nexus', 'orchard'], journal: [], bag: { found: ['lamp'], inUse: [] },
  };

  it('works everywhere without changing the game', async () => {
    expect(destinationsFrom('red-frontier')).toContain('orchard');
    expect((await loadPlace('orchard')).portals).toHaveLength(1);
    expect(journalPages([], ['orchard'])).toEqual([{ place: 'orchard', entries: [] }]);
    expect(parseSave(save)).toEqual(save);
    const emblem = emblemGeometry('orchard');
    expect(emblem.getAttribute('position').count).toBeGreaterThan(0);
    emblem.dispose();
  });

  it('leaves the ring of portals as it was', async () => {
    const { portals } = await loadPlace('nexus');
    expect(portals.map(({ leadsTo }) => leadsTo)).toEqual([...RING_WORLDS]);
  });

  it('can go away without harming a saved game', () => {
    host.deactivate('trees');
    expect(isPlaceId('orchard')).toBe(false);
    expect(destinationsFrom('red-frontier')).not.toContain('orchard');
    expect(parseSave(save)).toEqual({ ...save, place: 'nexus', revision: 0, pose: null, visited: ['nexus'] });
  });
});
