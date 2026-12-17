import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { extensionHost } from '@/systems/extensions/extensionHost';
import { startMods } from '@/systems/extensions/mods';
import { useSessionStore } from '@/systems/session/sessionStore';
import { installMod, removeMod, setModEnabled } from '@/modding/library/library';
import { changedSince, examine, listMods, statusOf } from '@/modding/library/manager';
import { useModStore } from '@/modding/library/modStore';
import { PACKAGE_LIMITS } from '@/modding/library/package';
import { folderOf, gather, type Packed } from '@/modding/library/packed';
import { openZip, ZIP_LIMITS } from '@/modding/library/zip';
import { PERMISSION_NAMES, type Permission } from '@/modding/permissions';
import { scriptDataWriter } from '@/modding/sandbox/scriptData';

const stored = vi.hoisted(() => new Map<string, unknown>());
vi.mock('@/systems/save/database', () => ({
  readValue: async (key: string) => stored.get(key),
  readValues: async (prefix: string) => [...stored].filter(([key]) => key.startsWith(prefix)).sort().map(([, value]) => value),
  writeValue: async (key: string, value: unknown) => void stored.set(key, structuredClone(value)),
  deleteValue: async (key: string) => void stored.delete(key),
}));

interface ZipEntry {
  stored?: boolean;
  flags?: number;
  method?: number;
  offset?: number;
}

/** Makes a zip as any ordinary program would, unless told to spoil an entry. */
function zip(files: Record<string, string | Uint8Array>, spoil: Record<string, ZipEntry> = {}): Blob {
  const parts: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const [path, content] of Object.entries(files)) {
    const data = Buffer.from(content as string);
    const how = spoil[path] ?? {};
    const packed = how.stored ? data : deflateRawSync(data);
    const name = Buffer.from(path);
    const shared = Buffer.alloc(26);
    shared.writeUInt16LE(20, 0);
    shared.writeUInt16LE(how.flags ?? 0x800, 2);
    shared.writeUInt16LE(how.method ?? (how.stored ? 0 : 8), 4);
    shared.writeUInt32LE(crc32(data), 10);
    shared.writeUInt32LE(packed.length, 14);
    shared.writeUInt32LE(data.length, 18);
    shared.writeUInt16LE(name.length, 22);
    const local = Buffer.concat([Buffer.from('PK\x03\x04'), shared, name, packed]);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(how.offset ?? offset, 10);
    directory.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), shared, tail, name]));
    parts.push(local);
    offset += local.length;
  }
  const entries = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1');
  end.writeUInt16LE(directory.length, 8);
  end.writeUInt16LE(directory.length, 10);
  end.writeUInt32LE(entries.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Blob([Buffer.concat([...parts, entries, end])]);
}

function mod(id: string, more: Record<string, unknown> = {}) {
  return {
    'mod.json': JSON.stringify({
      id, name: `Mod ${id}`, version: '1.0.0', api: '*', description: 'A test.', author: 'A tester',
      permissions: ['sounds'], content: { sounds: ['sound.json'] }, ...more,
    }),
    'sound.json': JSON.stringify({ voices: [{ id: 'bell', tones: [{ decay: 1 }] }] }),
  };
}

async function install(files: Record<string, string>, granted: readonly Permission[] = PERMISSION_NAMES) {
  const result = await installMod(files, granted);
  if (!result.ok) throw new Error(JSON.stringify(result.problems));
}

const messages = async (packed: Packed | Promise<Packed>) => {
  const result = await gather(await packed);
  return result.ok ? [] : result.problems.map(({ message }) => message);
};

const OFFICIAL = extensionHost.active;
const reset = () => {
  for (const id of extensionHost.active) if (!OFFICIAL.includes(id)) extensionHost.deactivate(id);
  useModStore.setState({ mods: [], atStart: [] });
};
beforeEach(() => {
  stored.clear();
  reset();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  reset();
});

describe('a mod in a zip file', () => {
  it('is read, however it was packed', async () => {
    const files = mod('bells');
    const inside = Object.fromEntries(Object.entries(files).map(([path, text]) => [`bells-1.0/${path}`, text]));
    for (const each of [zip(files), zip(files, { 'mod.json': { stored: true } }), zip(inside)]) {
      expect(await gather(await openZip(each))).toEqual({ ok: true, value: files });
    }
  });

  it('gives up only what the mod lists, and nothing a computer added', async () => {
    const extra = {
      '__MACOSX/mod.json': 'junk', '.git/mod.json': '{}', 'README.md': 'Hello', 'extra.json': '{', '../mod.json': '{}', 'photo.png': new Uint8Array([255, 0]),
    };
    expect(await gather(await openZip(zip({ ...extra, ...mod('bells') })))).toEqual({ ok: true, value: mod('bells') });
  });

  it('can be one of the examples', async () => {
    for (const name of ['lamplit-fen', 'wandering-painter']) {
      const root = join('mods', name);
      const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name));
      const read = await gather(await openZip(zip(Object.fromEntries(files.map((file) => [relative('mods', file), readFileSync(file)])))));
      expect(read.ok && (await examine(read.value))).toMatchObject({ ok: true, value: { replaces: null, reason: null } });
    }
  });

  it.each([
    ['is not a zip', new Blob(['Just some words that are long enough.']), 'This zip file is damaged'],
    ['is empty', new Blob([]), 'This zip file is damaged'],
    ['was cut short', new Blob([zip(mod('a')).slice(60)]), 'This zip file is damaged'],
    ['is enormous', { size: ZIP_LIMITS.bytes + 1 } as Blob, 'This file is too big.'],
    ['has far too many files', zip(Object.fromEntries(Array.from({ length: ZIP_LIMITS.entries + 1 }, (_, i) => [`${i}`, '']))), 'has 2001 files in it'],
  ])('is refused if it %s', async (_, file, message) => {
    await expect(openZip(file)).rejects.toThrow(message);
  });

  it.each<[string, Record<string, string>, Record<string, ZipEntry>, string]>([
    ['a password', mod('a'), { 'mod.json': { flags: 1 } }, 'This zip file has a password. Make one without.'],
    ['an unusual way of packing', mod('a'), { 'sound.json': { method: 93 } }, 'This zip file is packed in an unusual way. Make an ordinary one.'],
    ['a file that is not where it says', mod('a'), { 'sound.json': { offset: 7 } }, 'This zip file is damaged, or is not a zip file.'],
    ['a file far past the end', mod('a'), { 'sound.json': { offset: 4e9 } }, 'This zip file is damaged, or is not a zip file.'],
    ['contents that do not unpack', mod('a'), { 'sound.json': { stored: true, method: 8 } }, 'This zip file is damaged, or is not a zip file.'],
    ['no mod', { 'notes.txt': 'Hello' }, {}, 'There is no mod.json in there, so it is not a mod.'],
    ['two mods', { 'a/mod.json': '{}', 'b/mod.json': '{}' }, {}, 'There is more than one mod in there. Choose them one at a time.'],
  ])('is refused if it has %s', async (_, files, spoil, message) => {
    expect(await messages(openZip(zip(files, spoil)))).toEqual([message]);
  });

  it('cannot fill the memory by unpacking into something huge', async () => {
    const bomb = zip({ ...mod('a'), 'sound.json': ' '.repeat(60_000_000) });
    expect(bomb.size).toBeLessThan(100_000);
    expect(await messages(openZip(bomb))).toEqual([`is too big. The most is ${PACKAGE_LIMITS.characters} characters.`]);
  });

  it('never crashes the reader, whatever is in it', async () => {
    const whole = new Uint8Array(await zip(mod('a')).arrayBuffer());
    for (let at = 0; at < whole.length; at++) {
      const spoilt = whole.slice();
      spoilt[at] ^= 0xff;
      try {
        const result = await gather(await openZip(new Blob([spoilt])));
        if (!result.ok) expect(result.problems[0].message).toMatch(/[.]$/);
      } catch (error) {
        expect((error as Error).message).toMatch(/^This zip file /);
      }
    }
  });
});

describe('a mod in a folder', () => {
  const file = (path: string, content: string | Uint8Array) =>
    Object.assign(new File([content as string], path.split('/').at(-1)!), { webkitRelativePath: path });

  it('is read without its folder’s name', async () => {
    const files = Object.entries(mod('bells')).map(([path, text]) => file(`my-mod/${path}`, text));
    expect(await gather(folderOf([...files, file('my-mod/node_modules/x/mod.json', '{}')]))).toEqual({ ok: true, value: mod('bells') });
  });

  it('is refused if a file is not text', async () => {
    expect(await messages(folderOf([file('m/mod.json', new Uint8Array([0xff, 0xfe, 0x00]))]))).toEqual(['is not a text file. Save it as UTF-8.']);
  });
});

describe('looking at a mod before adding it', () => {
  it('stores nothing', async () => {
    expect((await examine(mod('bells'))).ok).toBe(true);
    expect(stored.size).toBe(0);
  });

  it('says what it would replace, and what is newly asked for', async () => {
    await install(mod('bells'));
    const files = { ...mod('bells', { version: '1.1.0', permissions: ['sounds', 'script'], content: { sounds: ['sound.json'], script: 'script.js' } }), 'script.js': '' };
    expect(await examine(files)).toMatchObject({ ok: true, value: { replaces: { version: '1.0.0' }, added: ['script'] } });
  });

  it('says if something it needs is missing', async () => {
    expect(await examine(mod('a', { dependencies: { bells: '^1.0.0' } })))
      .toMatchObject({ ok: true, value: { reason: 'It needs "bells", which is not installed.' } });
  });

  it('refuses the names of the game’s own content, even while a mod with its own name runs', async () => {
    expect(await examine(mod('nexus'))).toMatchObject({ ok: false, problems: [{ where: 'mod.json.id' }] });
    await install(mod('bells'));
    await startMods();
    expect((await examine(mod('bells'))).ok).toBe(true);
  });
});

describe('the list of mods', () => {
  /** What the player is told about each mod, by its id. */
  async function told() {
    const { mods } = await listMods();
    const { atStart, mods: running } = useModStore.getState();
    const changed = changedSince(atStart, mods.map(({ installed }) => installed));
    return Object.fromEntries(mods.map((each) => [each.installed.id, statusOf(each, running.find(({ id }) => id === each.installed.id), changed).text]));
  }
  const restart = async () => {
    reset();
    await startMods();
  };

  it('follows a mod from being added to being switched off', async () => {
    await startMods();
    await install(mod('a'));
    expect(await told()).toEqual({ a: 'Starts when you restart the game.' });
    await restart();
    expect(await told()).toEqual({ a: 'On.' });
    await install(mod('a', { version: '1.1.0' }));
    expect(await told()).toEqual({ a: 'The version you added starts when you restart the game.' });
    await setModEnabled('a', false);
    expect(await told()).toEqual({ a: 'On until you restart the game.' });
    await restart();
    expect(await told()).toEqual({ a: 'Off.' });
  });

  it('says at once what switching one off does to those that need it', async () => {
    await install(mod('bells'));
    await install(mod('tower', { dependencies: { bells: '*' } }));
    await restart();
    await setModEnabled('bells', false);
    expect(await told()).toEqual({
      bells: 'On until you restart the game.', tower: 'It will not start next time. It needs "bells", which is switched off.',
    });
    await setModEnabled('bells', true);
    expect(await told()).toEqual({ bells: 'On.', tower: 'On.' });
  });

  it('asks for a restart once something that was missing has been added', async () => {
    await install(mod('tower', { dependencies: { bells: '*' } }));
    await restart();
    expect(useSessionStore.getState().modsFailed).toBe(1);
    expect(await told()).toEqual({ tower: 'It cannot start. It needs "bells", which is not installed.' });
    await install(mod('bells'));
    expect(await told()).toEqual({
      bells: 'Starts when you restart the game.', tower: 'It did not start this time. Restart the game to try again.',
    });
    await restart();
    expect(useSessionStore.getState().modsFailed).toBe(0);
  });

  it('keeps mods that no longer work, with their names, so they can be removed', async () => {
    const put = (id: string, files: unknown) => stored.set(`mod:${id}`, { id, files, enabled: true, granted: [] });
    put('newer', mod('newer', { api: '^99.0.0', somethingNew: true }));
    put('spoilt', { ...mod('spoilt'), 'sound.json': '{' });
    put('empty', 7);
    expect(await told()).toEqual({
      newer: 'It cannot start. It was made for a different version of the game.',
      spoilt: 'It cannot start. Something is wrong with its files.',
      empty: 'It cannot start. Something is wrong with its files.',
    });
    const { mods } = await listMods();
    expect(mods.map(({ about }) => about.name)).toEqual(['empty', 'Mod newer', 'Mod spoilt']);
    for (const { installed } of mods) await removeMod(installed.id);
    expect(stored.size).toBe(0);
  });

  it('does not count a mod that was off all along as a change', async () => {
    await install(mod('a'));
    await setModEnabled('a', false);
    await restart();
    await removeMod('a');
    expect(changedSince(useModStore.getState().atStart, [])).toEqual(new Set());
  });

  it('passes on what went wrong while a mod was running', async () => {
    await install(mod('a'));
    await restart();
    useModStore.getState().warn('a', 'Its script stopped.');
    expect(await told()).toEqual({ a: 'On, but something went wrong. Its script stopped.' });
  });
});

it('a script cannot bring back what the player has deleted', async () => {
  vi.useFakeTimers();
  const write = scriptDataWriter('chatty');
  write('1');
  await removeMod('chatty', { forget: true });
  await vi.advanceTimersByTimeAsync(2000);
  write('2');
  await vi.advanceTimersByTimeAsync(2000);
  vi.useRealTimers();
  expect(stored.has('mod-data:chatty')).toBe(false);
});
