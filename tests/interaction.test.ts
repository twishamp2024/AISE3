import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { chooseFocus } from '@/systems/interaction/focus';
import { addInteractionTarget, interactionTargets, type InteractionTarget } from '@/systems/interaction/interactionRegistry';

const target = (id: string, x: number, z: number): InteractionTarget => ({
  id, point: new Vector3(x, 1, z), reach: 2.6, bodyRadius: 0.5, markerOffset: 0.5, prompt: id, onInteract: () => {},
});
const viewer = {
  feet: { x: 0, y: 0, z: 0 }, eye: { x: 0, y: 1.5, z: 0 }, direction: { x: 0, y: 0, z: -1 },
};
const visible = () => true;

describe('chooseFocus', () => {
  it('ignores things out of reach or behind you', () => {
    expect(chooseFocus([target('far', 0, -5)], viewer, null, visible)).toBeNull();
    expect(chooseFocus([target('behind', 0, 2)], viewer, null, visible)).toBeNull();
  });

  it('prefers the object nearest the middle of the view', () => {
    const chosen = chooseFocus([target('side', 1.3, -1.5), target('ahead', 0, -2)], viewer, null, visible);
    expect(chosen?.id).toBe('ahead');
  });

  it('falls back to the next object when the best is hidden', () => {
    const chosen = chooseFocus(
      [target('hidden', 0, -2), target('seen', 0.6, -2)], viewer, null, ({ id }) => id !== 'hidden',
    );
    expect(chosen?.id).toBe('seen');
  });

  it('does not flicker between two equal objects', () => {
    const pair = [target('left', -0.5, -2), target('right', 0.5, -2)];
    expect(chooseFocus(pair, viewer, 'right', visible)?.id).toBe('right');
    expect(chooseFocus(pair, viewer, 'left', visible)?.id).toBe('left');
  });
});

describe('objects that share an id', () => {
  it('never take each other over, or take each other away', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const first = target('well', 0, 0);
    const removeFirst = addInteractionTarget(first);
    const removeSecond = addInteractionTarget(target('well', 5, 5));
    expect(errors).toHaveBeenCalledOnce();
    removeSecond();
    expect(interactionTargets.get('well')).toBe(first);
    removeFirst();
    expect(interactionTargets.has('well')).toBe(false);
    errors.mockRestore();
  });
});
