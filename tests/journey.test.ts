import { describe, expect, it } from 'vitest';
import { destinationsFrom } from '@/systems/portals/destinations';
import { arrangeCards } from '@/systems/portals/hologramLayout';
import { coverAt, JOURNEY, nextPhase, pullAt } from '@/systems/portals/journey';
import { DIMENSION_IDS } from '@/systems/dimensions/catalogue';

describe('nextPhase', () => {
  it('waits for a choice', () => {
    expect(nextPhase({ phase: 'choosing', elapsed: 999, readyFor: null })).toBeNull();
  });

  it('crosses after the departure', () => {
    expect(nextPhase({ phase: 'departing', elapsed: JOURNEY.depart - 0.1, readyFor: null })).toBeNull();
    expect(nextPhase({ phase: 'departing', elapsed: JOURNEY.depart, readyFor: null })).toBe('crossing');
  });

  it('stays in the vortex until the destination is ready', () => {
    expect(nextPhase({ phase: 'crossing', elapsed: 60, readyFor: null })).toBeNull();
    expect(nextPhase({ phase: 'crossing', elapsed: 60, readyFor: JOURNEY.settle })).toBe('arriving');
  });

  it('stays in the vortex for a moment even when loading is instant', () => {
    expect(nextPhase({ phase: 'crossing', elapsed: 1, readyFor: 1 })).toBeNull();
  });
});

describe('the vortex', () => {
  it('is fully closed whenever places are swapped', () => {
    expect(coverAt('departing', JOURNEY.depart, 0, 0.016)).toBe(1);
    expect(coverAt('crossing', 0, 0, 0.016)).toBe(1);
    expect(coverAt('arriving', 0, 1, 0.016)).toBe(1);
  });

  it('is fully open once the journey ends', () => {
    expect(coverAt('arriving', JOURNEY.arrive, 1, 0.016)).toBe(0);
    expect(coverAt('idle', 0, 0, 0.016)).toBe(0);
  });

  it('pulls the camera in smoothly', () => {
    expect(pullAt(0)).toBe(0);
    expect(pullAt(JOURNEY.depart)).toBe(1);
  });
});

describe('destinationsFrom', () => {
  it.each(DIMENSION_IDS)('offers the other four dimensions from %s', (id) => {
    const destinations = destinationsFrom(id);
    expect(destinations).toHaveLength(4);
    expect(destinations).not.toContain(id);
  });

  it('offers one dimension per Nexus portal', () => {
    expect(destinationsFrom('nexus', 'red-frontier')).toEqual(['red-frontier']);
  });
});

describe('arrangeCards', () => {
  it.each([0.5, 0.9, 1, 1.78, 2.7])('keeps four cards apart and in view at aspect %s', (aspect) => {
    const { size, width, cards } = arrangeCards(4, aspect);
    const halfView = Math.tan((58 * Math.PI) / 360) * 2.8 * aspect;
    expect(width / 2).toBeLessThanOrEqual(halfView);
    for (const [i, a] of cards.entries()) {
      for (const b of cards.slice(i + 1)) {
        const apart = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
        expect(apart).toBeGreaterThan(size * 0.95);
      }
    }
  });

  it('centres a single card', () => {
    expect(arrangeCards(1, 1.78).cards).toEqual([{ x: 0, y: 0 }]);
  });
});
