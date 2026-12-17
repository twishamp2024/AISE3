import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadGame } from '@/systems/save/saveGame';

const stored = vi.hoisted(() => new Map<string, unknown>());
vi.mock('@/systems/save/database', () => ({
  readValue: async (key: string) => stored.get(key),
  writeValue: async (key: string, value: unknown) => void stored.set(key, value),
}));

beforeEach(() => stored.clear());

describe('loadGame', () => {
  it('puts aside a save it cannot read, before anything replaces it', async () => {
    const strange = { version: 99, place: 'nexus' };
    stored.set('autosave', strange);
    expect(await loadGame()).toBeNull();
    expect(stored.get('autosave.unreadable')).toEqual(strange);
  });

  it('puts nothing aside for a new explorer', async () => {
    expect(await loadGame()).toBeNull();
    expect(stored.size).toBe(0);
  });
});
