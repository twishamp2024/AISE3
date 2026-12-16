import { describe, expect, it } from 'vitest';
import { parseSave, SAVE_VERSION } from '@/systems/save/saveData';

const good = {
  version: SAVE_VERSION,
  place: 'red-frontier',
  pose: { position: [1, 2, 3], heading: 0.5 },
  visited: ['nexus', 'red-frontier'],
};

describe('parseSave', () => {
  it('accepts a complete save', () => {
    expect(parseSave(good)).toEqual(good);
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['text', 'hello'],
    ['another version', { ...good, version: 99 }],
    ['an unknown place', { ...good, place: 'atlantis' }],
    ['a missing pose', { ...good, pose: undefined }],
    ['a short position', { ...good, pose: { position: [1, 2], heading: 0 } }],
    ['a position that is not a number', { ...good, pose: { position: [1, NaN, 2], heading: 0 } }],
    ['a missing heading', { ...good, pose: { position: [1, 2, 3] } }],
  ])('rejects %s', (_, value) => {
    expect(parseSave(value)).toBeNull();
  });

  it('drops visited places that no longer exist', () => {
    expect(parseSave({ ...good, visited: ['nexus', 'atlantis', 4] })?.visited).toEqual(['nexus']);
  });
});
