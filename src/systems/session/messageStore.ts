import { create } from 'zustand';

/** A line from a mod, shown for a few seconds. */
export interface Message {
  text: string;
  /** The name of the mod, so nobody takes it for the game's own words. */
  from: string;
}

interface MessageState {
  message: (Message & { id: number }) | null;
  /** Takes the place of whatever was there. */
  show: (message: Message) => void;
  clear: (id: number) => void;
}

export const useMessageStore = create<MessageState>((set) => ({
  message: null,
  show: (message) => set(({ message: last }) => ({ message: { ...message, id: (last?.id ?? 0) + 1 } })),
  clear: (id) => set(({ message }) => (message?.id === id ? { message: null } : {})),
}));
