import { soundEngine } from '@/systems/audio/soundEngine';
import { useMessageStore } from '@/systems/session/messageStore';
import { useModStore } from '../library/modStore';
import type { ScriptServices } from './runScript';
import { scriptDataWriter } from './scriptData';

/** Connects a script to the real game. */
export const scriptServices = (id: string, name: string, saved: string): ScriptServices => ({
  saved,
  save: scriptDataWriter(id),
  say: (text) => useMessageStore.getState().show({ text, from: name }),
  play: (voice) => soundEngine.play(voice),
  complain: (message) => console.warn(`The script of the mod "${id}": ${message}`),
  stopped: (reason) => {
    console.warn(`The mod "${id}": ${reason}`);
    useModStore.getState().warn(id, reason);
  },
});
