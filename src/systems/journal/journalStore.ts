import { create } from 'zustand';
import type { PlaceId } from '@/systems/dimensions/catalogue';

/** Something the explorer looked at closely, in the words they read. */
export interface JournalEntry {
  /** The id of the object, such as "frozen-outpost.cairn". */
  id: string;
  place: PlaceId;
  title: string;
  text: readonly string[];
}

interface JournalState {
  /** In the order they were found. */
  entries: readonly JournalEntry[];
  /** The last thing looked at, if that was the first time. */
  justAdded: JournalEntry | null;
  isOpen: boolean;
  record: (entry: JournalEntry) => void;
  restore: (entries: readonly JournalEntry[]) => void;
  setOpen: (isOpen: boolean) => void;
}

/** An object that changes, like the floating core, gets a page per title. */
const samePage = (a: JournalEntry, b: JournalEntry) => a.id === b.id && a.title === b.title;

/** Adds a page, or rewrites it if its words have changed since. */
export function withEntry(entries: readonly JournalEntry[], entry: JournalEntry): readonly JournalEntry[] {
  return entries.some((page) => samePage(page, entry))
    ? entries.map((page) => (samePage(page, entry) ? entry : page))
    : [...entries, entry];
}

export const useJournalStore = create<JournalState>((set) => ({
  entries: [],
  justAdded: null,
  isOpen: false,
  record: (entry) =>
    set(({ entries }) => {
      const next = withEntry(entries, entry);
      return { entries: next, justAdded: next.length > entries.length ? entry : null };
    }),
  restore: (entries) => set({ entries }),
  setOpen: (isOpen) => set({ isOpen }),
}));
