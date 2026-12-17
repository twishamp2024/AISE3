import { beforeEach, describe, expect, it } from 'vitest';
import { PHYSICS_TIMESTEP as DT, PLAYER } from '@/config/player';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { isUsing, useBagStore } from '@/systems/inventory/bagStore';
import { turnToPortal } from '@/systems/inventory/bearing';
import { createGear, items } from '@/systems/inventory/equipment';
import { Locomotion } from '@/systems/player/locomotion';
import { isPanelOpen } from '@/systems/session/control';
import { panels, usePanelStore } from '@/systems/session/panelStore';

const bag = () => useBagStore.getState();

describe('the bag', () => {
  beforeEach(() => useBagStore.setState({ found: [], inUse: [], portraits: {} }));

  it('uses something as soon as it is found', () => {
    bag().collect('lamp');
    expect(bag().found).toEqual(['lamp']);
    expect(isUsing('light')).toBe(true);
  });

  it('holds only one of each, and leaves it put away if found again', () => {
    bag().collect('lamp');
    bag().toggle('lamp');
    bag().collect('lamp');
    expect(bag().found).toEqual(['lamp']);
    expect(isUsing('light')).toBe(false);
  });

  it('puts things away and takes them out again', () => {
    bag().collect('seed');
    bag().collect('scarf');
    bag().toggle('seed');
    expect(bag().inUse).toEqual(['scarf']);
    expect(isUsing('drift')).toBe(false);
    bag().toggle('seed');
    expect(isUsing('drift')).toBe(true);
  });

  it('cannot use what has not been found', () => {
    bag().toggle('seed');
    expect(bag().inUse).toEqual([]);
  });

  it('puts up with items it does not know', () => {
    bag().restore({ found: ['sword', 'lamp'], inUse: ['sword', 'lamp'] });
    expect(isUsing('light')).toBe(true);
    expect(isUsing('drift')).toBe(false);
  });

  it('counts as an open panel, so the explorer stands still', () => {
    useInteractionStore.setState({ inspection: null });
    expect(isPanelOpen()).toBe(false);
    usePanelStore.getState().setOpen('bag');
    expect(isPanelOpen()).toBe(true);
    usePanelStore.getState().setOpen(null);
    expect(panels.all().map(({ id, key }) => [id, key.label])).toEqual([['journal', 'J'], ['bag', 'B']]);
  });
});

describe('the equipment', () => {
  it('is all there, each thing with its own world', () => {
    expect(Object.fromEntries(items.all().map(({ id }) => [id, items.ownerOf(id)]))).toEqual({
      lamp: 'forgotten-ruins', bells: 'red-frontier', scarf: 'frozen-outpost', compass: 'iron-district', seed: 'unknown-planet',
    });
    expect(items.get('bells').stepSound).toBe('bells');
    expect(items.get('compass').effects).toEqual(['compass']);
  });

  it.each(items.all().map(({ id }) => id))('describes the %s and builds it low-poly', (item) => {
    const { name, does, prompt, text } = items.get(item);
    for (const words of [name, does, prompt, ...text]) expect(words.trim()).not.toBe('');
    const gear = createGear(item);
    const corners = [gear.solid, gear.glow].reduce((sum, part) => sum + (part?.getAttribute('position').count ?? 0), 0);
    expect(corners / 3).toBeGreaterThan(20);
    expect(corners / 3).toBeLessThan(700);
    gear.solid.computeBoundingSphere();
    expect(gear.solid.boundingSphere?.radius).toBeLessThan(0.5);
    gear.dispose();
  });
});

describe('the gate compass', () => {
  const portal = (x: number, z: number): PortalPlacement => ({ position: [x, 0, z], rotation: 0 });

  it('points ahead, right, left and behind', () => {
    const here = { x: 0, z: 0 };
    expect(turnToPortal([portal(0, -5)], here, 0)).toBeCloseTo(0);
    expect(turnToPortal([portal(5, 0)], here, 0)).toBeCloseTo(Math.PI / 2);
    expect(turnToPortal([portal(-5, 0)], here, 0)).toBeCloseTo(-Math.PI / 2);
    expect(Math.abs(turnToPortal([portal(0, 5)], here, 0) ?? 0)).toBeCloseTo(Math.PI);
  });

  it('turns right as the explorer turns left', () => {
    expect(turnToPortal([portal(0, -5)], { x: 0, z: 0 }, 0.4)).toBeCloseTo(0.4);
  });

  it('chooses the nearest portal, and gives up without one', () => {
    expect(turnToPortal([portal(0, -9), portal(3, 0)], { x: 0, z: 0 }, 0)).toBeCloseTo(Math.PI / 2);
    expect(turnToPortal([], { x: 0, z: 0 }, 0)).toBeNull();
  });
});

describe('the drifting seed', () => {
  const fall = (drifting: boolean) => {
    const faller = new Locomotion();
    const still = { direction: { x: 0, z: 0 }, speed: 0, jumpPressed: false, drifting };
    for (let i = 0; i < 90; i++) faller.step(still, false, DT);
    return -faller.velocity.y;
  };

  it('slows a fall and nothing else', () => {
    expect(fall(true)).toBeCloseTo(PLAYER.driftSpeed);
    expect(fall(false)).toBeGreaterThan(PLAYER.driftSpeed * 5);
  });

  it('leaves jumps as high as ever', () => {
    const top = (drifting: boolean) => {
      const jumper = new Locomotion();
      let height = 0;
      const still = { direction: { x: 0, z: 0 }, speed: 0, drifting };
      jumper.step({ ...still, jumpPressed: true }, true, DT);
      while (jumper.velocity.y > 0) {
        height += jumper.velocity.y * DT;
        jumper.step({ ...still, jumpPressed: false }, false, DT);
      }
      return height;
    };
    expect(top(true)).toBeCloseTo(top(false));
  });
});
