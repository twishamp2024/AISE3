import { beforeEach, describe, expect, it } from 'vitest';
import { abandonRest, resumeRest, standUp } from '@/systems/resting/rester';
import { restState, type Rest } from '@/systems/resting/restState';
import { useJournalStore } from '@/systems/journal/journalStore';
import {
  closedAt, DURATION, holdsSeat, liftAt, nextPhase, progressAt, veilAt, weightAt, type DrivePhase,
} from '@/world/iron-district/transport/drive';
import {
  BITS, checkCode, CODES, DESTINATIONS, destinationOf, flipBit, formatCode, HOME_CODE, HOME_PLACE, mcbOf, WONDERS,
} from '@/world/iron-district/transport/destinations';
import { ANCIENT_LORE } from '@/world/wonders/lore/ancient';
import { journalText, loreId, type Lore } from '@/world/wonders/lore/lore';
import { MODERN_LORE } from '@/world/wonders/lore/modern';

describe('the console codes', () => {
  it('sends every ancient code to the ancient Wonders, and every new one to the new', () => {
    const expected: Record<string, string> = {
      '0000': 'great-pyramid',
      '0001': 'hanging-gardens',
      '0010': 'statue-of-zeus',
      '0011': 'temple-of-artemis',
      '0100': 'mausoleum',
      '0101': 'colossus-of-rhodes',
      '0110': 'lighthouse-of-alexandria',
      '1000': 'great-wall',
      '1001': 'petra',
      '1010': 'christ-the-redeemer',
      '1011': 'machu-picchu',
      '1100': 'chichen-itza',
      '1101': 'colosseum',
      '1110': 'taj-mahal',
      '1111': 'iron-district',
    };
    for (const [bits, place] of Object.entries(expected)) {
      const destination = destinationOf(parseInt(bits, 2));
      expect(destination?.place).toBe(place);
      if (destination?.era) expect(destination.era).toBe(bits[0] === '0' ? 'ancient' : 'new');
    }
    expect(DESTINATIONS).toHaveLength(Object.keys(expected).length);
  });

  it('keeps every code and place unique, all in one table', () => {
    expect(new Set(DESTINATIONS.map(({ code }) => code)).size).toBe(DESTINATIONS.length);
    expect(new Set(DESTINATIONS.map(({ place }) => place)).size).toBe(DESTINATIONS.length);
    expect(WONDERS).toHaveLength(14);
    expect(WONDERS.filter(({ era }) => era === 'ancient')).toHaveLength(7);
  });

  it('keeps 1111 for the way home', () => {
    expect(HOME_CODE).toBe(0b1111);
    expect(checkCode(HOME_CODE, 'taj-mahal')).toEqual({ ok: true, destination: destinationOf(HOME_CODE) });
    expect(destinationOf(HOME_CODE)?.place).toBe(HOME_PLACE);
  });

  it('refuses the unassigned code and anything out of range, without moving', () => {
    const unassigned = checkCode(0b0111, 'iron-district');
    expect(unassigned.ok).toBe(false);
    if (!unassigned.ok) expect(unassigned.reason).toContain('0 111');
    for (const code of [-1, CODES, 2.5, Number.NaN]) expect(checkCode(code, 'iron-district').ok).toBe(false);
  });

  it('does not travel to where the factory already stands', () => {
    expect(checkCode(0b0000, 'great-pyramid').ok).toBe(false);
    expect(checkCode(HOME_CODE, 'iron-district').ok).toBe(false);
    expect(checkCode(0b0000, 'iron-district').ok).toBe(true);
  });

  it('reads and turns bits with the MCB on the left', () => {
    expect(formatCode(0b0101)).toBe('0 101');
    expect(mcbOf(0b1000)).toBe(1);
    expect(flipBit(0b0000, 0)).toBe(0b1000);
    expect(flipBit(0b0000, BITS - 1)).toBe(0b0001);
    expect(flipBit(flipBit(0b1010, 2), 2)).toBe(0b1010);
  });
});

/** Runs a journey from the console to the end, with the place changing on time. */
function journey(dt = 1 / 30) {
  const seen: { phase: DrivePhase; elapsed: number }[] = [];
  let phase: DrivePhase = 'sealing';
  let elapsed = 0;
  let changed = false;
  for (let step = 0; step < 10_000 && phase !== 'idle'; step++) {
    seen.push({ phase, elapsed });
    elapsed += dt;
    if (phase === 'travelling' && elapsed > 3.4) changed = true;
    const next = nextPhase({ phase, elapsed, changed });
    if (next) {
      phase = next;
      elapsed = 0;
      if (next === 'idle') changed = false;
    }
  }
  return { seen, ended: phase === 'idle' };
}

describe('the journey', () => {
  it('seals, goes weightless, travels, lands and opens, in that order', () => {
    const { seen, ended } = journey();
    expect(ended).toBe(true);
    const order = seen.map(({ phase }) => phase).filter((phase, index, all) => phase !== all[index - 1]);
    expect(order).toEqual(['sealing', 'rising', 'travelling', 'landing', 'opening']);
  });

  it('takes its time rather than jumping', () => {
    const total = Object.values(DURATION).reduce((sum, seconds) => sum + seconds, 0);
    expect(total).toBeGreaterThan(15);
  });

  it('waits at the change until the new place is there', () => {
    expect(nextPhase({ phase: 'travelling', elapsed: 999, changed: false })).toBeNull();
    expect(nextPhase({ phase: 'travelling', elapsed: DURATION.travelling, changed: true })).toBe('landing');
  });

  it('closes up before anything floats, and opens only once things have weight again', () => {
    expect(closedAt('sealing', DURATION.sealing)).toBeCloseTo(1);
    expect(weightAt('sealing', DURATION.sealing)).toBe(1);
    expect(weightAt('travelling', 2)).toBe(0);
    expect(weightAt('landing', DURATION.landing)).toBe(1);
    expect(closedAt('opening', 0)).toBe(1);
    expect(closedAt('opening', DURATION.opening)).toBeCloseTo(0);
    expect(closedAt('idle', 0)).toBe(0);
  });

  it('lifts the seated explorer only gently, and never while there is weight', () => {
    for (let time = 0; time < 10; time += 0.25) {
      expect(liftAt('travelling', 1, time)).toBeGreaterThan(0);
      expect(liftAt('travelling', 1, time)).toBeLessThan(0.3);
      expect(liftAt('idle', 0, time)).toBe(0);
    }
  });

  it('hides the change of place behind the light', () => {
    expect(veilAt('travelling', 3.4, false)).toBeCloseTo(1);
    expect(veilAt('sealing', 1, false)).toBe(0);
  });

  it('holds the explorer in the seat until the doors begin to open', () => {
    for (const phase of ['sealing', 'rising', 'travelling', 'landing'] as const) expect(holdsSeat(phase)).toBe(true);
    expect(holdsSeat('opening')).toBe(false);
    expect(holdsSeat('idle')).toBe(false);
  });

  it('fills the progress bar steadily', () => {
    const { seen } = journey();
    const progress = seen.map(({ phase, elapsed }) => progressAt(phase, elapsed));
    for (let index = 1; index < progress.length; index++) expect(progress[index]).toBeGreaterThanOrEqual(progress[index - 1] - 1e-9);
    expect(progress.at(-1)).toBe(1);
  });
});

describe('the seat that holds', () => {
  let holding = true;
  const seat: Rest = {
    beside: [0, 0, 1],
    spots: [{ position: [0, 0.5, 0], heading: 0, pose: 'sit' }] as unknown as Rest['spots'],
    views: { first: { yaw: 0, pitch: 0 }, third: { yaw: 0, pitch: 0 } } as unknown as Rest['views'],
    leave: 'Stand up',
    held: () => holding,
  };

  beforeEach(() => {
    abandonRest();
    holding = true;
  });

  it('keeps the explorer seated during a journey, and lets them up after', () => {
    resumeRest(seat);
    standUp();
    expect(restState.run?.phase).toBe('settling');
    holding = false;
    standUp();
    expect(restState.run?.phase).toBe('rising');
  });
});

const ALL_LORE: readonly Lore[] = [...ANCIENT_LORE, ...MODERN_LORE];

describe('the history of each Wonder', () => {
  it('covers every Wonder the factory can reach, once', () => {
    expect(ALL_LORE.map(({ place }) => place).sort()).toEqual(WONDERS.map(({ place }) => place).sort());
  });

  it('gives history, architecture and significance for each', () => {
    for (const lore of ALL_LORE) {
      expect(lore.history.length).toBeGreaterThan(0);
      expect(lore.architecture.length).toBeGreaterThan(0);
      expect(lore.significance.length).toBeGreaterThan(0);
    }
  });

  it('says only the Great Pyramid of the ancient seven still stands', () => {
    const standing = ANCIENT_LORE.filter(({ status }) => /still standing/i.test(status));
    expect(standing.map(({ place }) => place)).toEqual(['great-pyramid']);
  });

  it('presents the Hanging Gardens as debated, and as a reconstruction', () => {
    const gardens = ANCIENT_LORE.find(({ place }) => place === 'hanging-gardens');
    expect(gardens?.status).toMatch(/argued|debated|uncertain/i);
    expect(gardens?.reconstruction).toBeTruthy();
  });

  it('marks every lost ancient Wonder as a reconstruction', () => {
    for (const lore of ANCIENT_LORE) {
      if (lore.place !== 'great-pyramid') expect(lore.reconstruction, lore.name).toBeTruthy();
    }
  });

  it('labels every legend in the journal as not documented fact', () => {
    for (const lore of ALL_LORE) {
      const lines = journalText(lore);
      for (const { text } of lore.hearsay) {
        const line = lines.find((written) => written.endsWith(text));
        expect(line).toMatch(/^(Legend|Rumour|Uncertain|Myth), not documented fact: /);
      }
      expect(lines.filter((line) => line.startsWith('History: '))).toHaveLength(lore.history.length);
    }
  });
});

describe('recording a Wonder', () => {
  beforeEach(() => useJournalStore.setState({ entries: [], justAdded: null }));

  it('writes one entry per Wonder, however often it is studied', () => {
    const [pyramid] = ALL_LORE;
    const entry = { id: loreId(pyramid), place: pyramid.place, title: pyramid.name, text: journalText(pyramid) };
    useJournalStore.getState().record(entry);
    useJournalStore.getState().record(entry);
    expect(useJournalStore.getState().entries).toHaveLength(1);
    expect(useJournalStore.getState().entries[0].id).toBe('great-pyramid.history');
  });
});
