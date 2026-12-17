import { voices } from '@/systems/audio/sounds';
import type { ExtensionContext } from '@/systems/extensions/extension';
import type { GameEventName } from '@/systems/extensions/events';
import { check, oneOf, text } from '../format';
import type { Mod } from '../modPackage';
import { modded } from '../permissions';
import { openSandbox, type OpenSandbox } from './sandbox';

/** What the game does for a script. Nothing else it asks for has any effect. */
export interface ScriptServices {
  /** What the script saved last time, as JSON. */
  saved: string;
  save: (json: string) => void;
  say: (text: string) => void;
  play: (voice: string) => void;
  /** Something is wrong, but the script carries on. For the mod's author. */
  complain: (message: string) => void;
  /** The script has been ended. The rest of the mod still works. For players. */
  stopped: (reason: string) => void;
}

/** What a script can be told about. */
const EVENTS: readonly GameEventName[] = [
  'place:entered', 'place:left', 'object:used', 'object:inspected', 'item:found', 'photo:taken',
];

export const SCRIPT_LIMITS = {
  /** Characters in one message, which is also the most that can be saved. */
  message: 32_000,
  messagesPerSecond: 100,
  say: 140,
  /** More than this in a minute is a nuisance. */
  saysPerMinute: 20,
  /** After this many complaints, the rest are dropped. */
  complaints: 50,
  complaint: 600,
  /** Seconds between sounds. */
  playGap: 0.1,
  /** Seconds between checks that it still answers, and how many it may miss. */
  ping: 4,
  misses: 3,
} as const;

const KIND = oneOf(['say', 'play', 'save', 'error', 'broken', 'pong']);
const SAY = text(SCRIPT_LIMITS.say);

/**
 * Runs a mod's script in the sandbox, and returns a function that ends it.
 * Whatever it sends is from a stranger, so each message is checked here.
 */
export function runScript(
  { manifest: { id, dependencies }, script = '' }: Mod,
  events: ExtensionContext['events'],
  services: ScriptServices,
  open: OpenSandbox = openSandbox,
): () => void {
  let running = true;
  let windowStart = performance.now();
  let received = 0;
  let lastPlayed = -Infinity;
  let missed = 0;
  let complaints = 0;
  let says: number[] = [];

  const end = () => {
    if (!running) return;
    running = false;
    clearInterval(timer);
    sandbox.close();
  };
  const stop = (reason: string) => {
    if (!running) return;
    end();
    services.stopped(reason);
  };

  const complain = (about: unknown) => {
    if (++complaints > SCRIPT_LIMITS.complaints) return;
    services.complain(typeof about === 'string' ? about.slice(0, SCRIPT_LIMITS.complaint) : 'Something went wrong.');
    if (complaints === SCRIPT_LIMITS.complaints) services.complain('It has complained too often. Nothing more will be listed.');
  };

  const receive = (data: unknown) => {
    if (!running) return;
    const now = performance.now();
    if (now - windowStart > 1000) {
      windowStart = now;
      received = 0;
    }
    if (++received > SCRIPT_LIMITS.messagesPerSecond) return stop('Its script was stopped, because it asked for too much at once.');
    if (typeof data !== 'string') return;
    if (data.length > SCRIPT_LIMITS.message) return complain(`A message was ignored. The most is ${SCRIPT_LIMITS.message} characters.`);
    let message: unknown;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    if (typeof message !== 'object' || message === null) return;
    const { kind: asked, value = null } = message as { kind?: unknown; value?: unknown };
    const kind = check(KIND, asked, 'kind');
    if (!kind.ok) return;
    try {
      obey(kind.value, value, now);
    } catch {
      // Such as a value nested so deeply that it cannot be written down.
      stop('Its script was stopped, because it sent something the game cannot read.');
    }
  };

  function obey(kind: 'say' | 'play' | 'save' | 'error' | 'broken' | 'pong', value: unknown, now: number): void {
    switch (kind) {
      case 'pong': missed = 0; break;
      case 'error': complain(value); break;
      case 'broken':
        complain(value);
        stop('Its script has a mistake in it and could not start.');
        break;
      case 'save': {
        // Written again, it can be longer than it was in the message.
        const json = JSON.stringify(value);
        if (json.length <= SCRIPT_LIMITS.message) services.save(json);
        else complain(`mod.save was ignored. The most is ${SCRIPT_LIMITS.message} characters.`);
        break;
      }
      case 'say': {
        const said = check(SAY, value, 'mod.say');
        says = says.filter((time) => now - time < 60_000);
        if (says.length >= SCRIPT_LIMITS.saysPerMinute) complain(`mod.say was ignored. The most is ${SCRIPT_LIMITS.saysPerMinute} in a minute.`);
        else if (said.ok) {
          says.push(now);
          services.say(said.value);
        } else complain(`${said.problems[0].where} ${said.problems[0].message}`);
        break;
      }
      case 'play': {
        const voice = typeof value === 'string' ? voiceNamed(value) : null;
        if (!voice) complain(`mod.play names a voice that does not exist: "${typeof value === 'string' ? value.slice(0, 80) : typeof value}".`);
        else if (now - lastPlayed >= SCRIPT_LIMITS.playGap * 1000) {
          lastPlayed = now;
          services.play(voice);
        }
      }
    }
  }

  /** As in the mod's files: its own come first, then the game's, then those of its dependencies. */
  function voiceNamed(name: string): string | null {
    if (!name.includes(':')) return [modded(id, name), name].find((voice) => voices.has(voice)) ?? null;
    return dependencies.has(name.split(':')[0]) && voices.has(name) ? name : null;
  }

  const timer = setInterval(() => {
    // Browsers slow hidden pages down, which is not the script's fault.
    if (typeof document !== 'undefined' && document.hidden) {
      missed = 0;
      return;
    }
    if (missed >= SCRIPT_LIMITS.misses) return stop('Its script was stopped, because it no longer answered.');
    missed++;
    sandbox.send(JSON.stringify({ event: 'ping' }));
  }, SCRIPT_LIMITS.ping * 1000);

  const sandbox = open({ id, code: script, saved: services.saved }, receive);
  for (const event of EVENTS) {
    events.on(event, (detail) => {
      if (running) sandbox.send(JSON.stringify({ event, detail }));
    });
  }
  return end;
}
