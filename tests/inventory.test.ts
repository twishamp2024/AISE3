import { beforeEach, describe, expect, it } from 'vitest';
import { PHYSICS_TIMESTEP as DT, PLAYER } from '@/config/player';
import type { PortalPlacement } from '@/systems/dimensions/place';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { isUsing, useBagStore } from '@/systems/inventory/bagStore';
import { turnToPortal } from '@/systems/inventory/bearing';
import { EQUIPMENT, ITEM_IDS } from '@/systems/inventory/equipment';
import { createGear } from '@/systems/inventory/gearGeometry';
import { Locomotion } from '@/systems/player/locomotion';
import { isPanelOpen } from '@/systems/session/control';

const bag = () => useBagStore.getState();

describe('the bag', () => {
  beforeEach(() => useBagStore.setState({ found: [], inUse: [], isOpen: false, portraits: {} }));

  it('uses something as soon as it is found', () => {
    bag().collect('lamp');
    expect(bag().found).toEqual(['lamp']);
    expect(isUsing('lamp')).toBe(true);
  });

  it('holds only one of each, and leaves it put away if found again', () => {
    bag().collect('lamp');
    bag().toggle('lamp');
    bag().collect('lamp');
    expect(bag().found).toEqual(['lamp']);
    expect(isUsing('lamp')).toBe(false);
  });

  it('puts things away and takes them out again', () => {
    bag().collect('bells');
    bag().collect('scarf');
    bag().toggle('bells');
    expect(bag().inUse).toEqual(['scarf']);
    bag().toggle('bells');
    expect(isUsing('bells')).toBe(true);
  });

  it('cannot use what has not been found', () => {
    bag().toggle('seed');
    expect(bag().inUse).toEqual([]);
  });

  it('counts as an open panel, so the explorer stands still', () => {
    useInteractionStore.setState({ inspection: null });
    expect(isPanelOpen()).toBe(false);
    bag().setOpen(true);
    expect(isPanelOpen()).toBe(true);
  });
});

describe('the equipment', () => {
  it.each(ITEM_IDS)('describes the %s and builds it low-poly', (item) => {
    const { name, does, prompt, text } = EQUIPMENT[item];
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
