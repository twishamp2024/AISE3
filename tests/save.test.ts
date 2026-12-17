import { describe, expect, it } from 'vitest';
import { parseSave, revisionOf, SAVE_VERSION } from '@/systems/save/saveData';

const good = {
  version: SAVE_VERSION,
  place: 'red-frontier',
  revision: revisionOf('red-frontier'),
  pose: { position: [1, 2, 3], heading: 0.5 },
  visited: ['nexus', 'red-frontier'],
  journal: [{ id: 'red-frontier.well', place: 'red-frontier', title: 'The well', text: ['Deep.'] }],
  bag: { found: ['bells', 'lamp'], inUse: ['lamp'] },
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
    ['a place that is not text', { ...good, place: 4 }],
    ['a missing pose', { ...good, pose: undefined }],
    ['a short position', { ...good, pose: { position: [1, 2], heading: 0 } }],
    ['a position that is not a number', { ...good, pose: { position: [1, NaN, 2], heading: 0 } }],
    ['a missing heading', { ...good, pose: { position: [1, 2, 3] } }],
  ])('rejects %s', (_, value) => {
    expect(parseSave(value)).toBeNull();
  });

  it('forgets only the position when the place has changed shape', () => {
    const { revision, ...older } = good;
    expect(revision).toBeGreaterThan(0);
    expect(parseSave(older)).toEqual({ ...good, pose: null });
  });

  it('goes home with everything else when the place is missing', () => {
    expect(parseSave({ ...good, place: 'atlantis', revision: 0 })).toEqual({
      ...good, place: 'nexus', revision: revisionOf('nexus'), pose: null,
    });
  });

  it('reads saves from before there was a journal', () => {
    const { journal, ...older } = good;
    expect(journal).toHaveLength(1);
    expect(parseSave(older)).toEqual({ ...good, journal: [] });
  });

  it('keeps the sound journal entries and drops the rest', () => {
    const [entry] = good.journal;
    const broken = [null, 'a', { ...entry, place: 'atlantis' }, { ...entry, text: 'x' }, { ...entry, text: [1] }];
    expect(parseSave({ ...good, journal: [...broken, entry] })?.journal).toEqual([entry]);
    expect(parseSave({ ...good, journal: 'lost' })?.journal).toEqual([]);
  });

  it('reads saves from before there was a bag', () => {
    const { bag, ...older } = good;
    expect(bag.found).toHaveLength(2);
    expect(parseSave(older)?.bag).toEqual({ found: [], inUse: [] });
  });

  it('keeps what it can from a damaged bag, and uses only what was found', () => {
    const bag = { found: ['lamp', 'sword', 'lamp', 4], inUse: ['lamp', 'seed'] };
    expect(parseSave({ ...good, bag })?.bag).toEqual({ found: ['lamp', 'sword'], inUse: ['lamp'] });
    for (const broken of [null, 'bag', { found: 'lamp' }, { inUse: ['lamp'] }]) {
      expect(parseSave({ ...good, bag: broken })?.bag).toEqual({ found: [], inUse: [] });
    }
  });

  it('drops visited places that no longer exist', () => {
    expect(parseSave({ ...good, visited: ['nexus', 'atlantis', 4] })?.visited).toEqual(['nexus']);
  });
});
