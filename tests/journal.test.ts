import { beforeEach, describe, expect, it } from 'vitest';
import { journalPages, openingPlace } from '@/systems/journal/journalPages';
import { useJournalStore, type JournalEntry } from '@/systems/journal/journalStore';

const well: JournalEntry = { id: 'red-frontier.well', place: 'red-frontier', title: 'The well', text: ['Deep.'] };
const cairn: JournalEntry = { id: 'frozen-outpost.cairn', place: 'frozen-outpost', title: 'The cairn', text: ['Tall.'] };
const journal = useJournalStore;

beforeEach(() => journal.setState({ entries: [], justAdded: null, isOpen: false }));

describe('recording', () => {
  it('keeps things in the order they were found, and says when one is new', () => {
    journal.getState().record(well);
    expect(journal.getState().justAdded).toEqual(well);
    journal.getState().record(cairn);
    expect(journal.getState().entries).toEqual([well, cairn]);
  });

  it('never writes the same thing twice', () => {
    journal.getState().record(well);
    journal.getState().record(cairn);
    journal.getState().record({ ...well, text: ['Deeper.'] });
    expect(journal.getState().justAdded).toBeNull();
    expect(journal.getState().entries).toEqual([{ ...well, text: ['Deeper.'] }, cairn]);
  });

  it('keeps both descriptions of something that changes', () => {
    journal.getState().record(well);
    journal.getState().record({ ...well, title: 'The dry well' });
    expect(journal.getState().entries).toHaveLength(2);
  });
});

describe('pages', () => {
  it('has one for each world visited, even with nothing on it', () => {
    const pages = journalPages([cairn], ['nexus', 'frozen-outpost', 'forgotten-ruins']);
    expect(pages).toEqual([
      { place: 'forgotten-ruins', entries: [] },
      { place: 'frozen-outpost', entries: [cairn] },
    ]);
  });

  it('does not give away worlds that are still to be found', () => {
    expect(journalPages([], ['nexus'])).toEqual([]);
  });

  it('opens where you are, or where you last found something', () => {
    const entries = [well, cairn];
    const pages = journalPages(entries, ['nexus', 'red-frontier', 'frozen-outpost']);
    expect(openingPlace(pages, entries, 'red-frontier')).toBe('red-frontier');
    expect(openingPlace(pages, entries, 'nexus')).toBe('frozen-outpost');
    expect(openingPlace([], [], 'nexus')).toBeNull();
  });
});
