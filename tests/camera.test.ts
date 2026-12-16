import { Euler, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { CAMERA } from '@/config/camera';
import { angleDelta } from '@/lib/math';
import { clampPitch, nextClearDistance, viewDirection, zoomBy } from '@/systems/camera/cameraMath';

describe('camera maths', () => {
  it('matches the direction a three.js camera looks', () => {
    for (const [yaw, pitch] of [[0, 0], [1.2, 0.4], [-2.8, -1.1]]) {
      const expected = new Vector3(0, 0, -1).applyEuler(new Euler(pitch, yaw, 0, 'YXZ'));
      const actual = viewDirection(yaw, pitch);
      expect(actual.x).toBeCloseTo(expected.x);
      expect(actual.y).toBeCloseTo(expected.y);
      expect(actual.z).toBeCloseTo(expected.z);
    }
  });

  it('limits pitch more tightly in third person', () => {
    expect(clampPitch(1.4, 0)).toBeCloseTo(1.4);
    expect(clampPitch(1.4, 1)).toBeCloseTo(CAMERA.thirdPerson.maxPitch);
  });

  it('keeps zoom within its limits', () => {
    expect(zoomBy(5, 100)).toBeGreaterThan(5);
    expect(zoomBy(5, 1e6)).toBe(CAMERA.thirdPerson.maxDistance);
    expect(zoomBy(5, -1e6)).toBe(CAMERA.thirdPerson.minDistance);
  });

  it('pulls in at once and eases back out', () => {
    expect(nextClearDistance(5, 1, 5, 1 / 60)).toBe(1);
    const easing = nextClearDistance(1, 5, 5, 1 / 60);
    expect(easing).toBeGreaterThan(1);
    expect(easing).toBeLessThan(1.5);
  });

  it('glides in behind leaves, but never into a wall', () => {
    const gliding = nextClearDistance(5, 5, 1, 1 / 60);
    expect(gliding).toBeGreaterThan(4);
    expect(gliding).toBeLessThan(5);
    expect(nextClearDistance(5, 3, 1, 1 / 60)).toBe(3);
  });

  it('turns the short way round', () => {
    expect(angleDelta(3, -3)).toBeCloseTo(Math.PI * 2 - 6);
    expect(angleDelta(0.1, 6.2)).toBeCloseTo(6.1 - Math.PI * 2);
  });
});
