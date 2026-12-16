import { describe, expect, it } from 'vitest';
import { PHYSICS_TIMESTEP as DT, PLAYER } from '@/config/player';
import { headingOf, Locomotion, moveDirection } from '@/systems/player/locomotion';

const still = { direction: { x: 0, z: 0 }, speed: 0, jumpPressed: false };
const jump = { ...still, jumpPressed: true };

describe('moveDirection', () => {
  it('walks into the screen when facing -Z', () => {
    const direction = moveDirection({ x: 0, z: 1 }, 0);
    expect(direction.x).toBeCloseTo(0);
    expect(direction.z).toBeCloseTo(-1);
  });

  it('follows the view when it turns left', () => {
    const direction = moveDirection({ x: 0, z: 1 }, Math.PI / 2);
    expect(direction.x).toBeCloseTo(-1);
    expect(direction.z).toBeCloseTo(0);
  });

  it('strafes right at a right angle to the view', () => {
    const direction = moveDirection({ x: 1, z: 0 }, 0);
    expect(direction.x).toBeCloseTo(1);
    expect(direction.z).toBeCloseTo(0);
  });

  it('is no faster on diagonals', () => {
    const { x, z } = moveDirection({ x: 1, z: 1 }, 0.7);
    expect(Math.hypot(x, z)).toBeCloseTo(1);
  });

  it('gives a heading that faces the way you move', () => {
    for (const yaw of [-2.5, -1, 0, 0.4, 3]) {
      expect(headingOf(moveDirection({ x: 0, z: 1 }, yaw))).toBeCloseTo(yaw);
    }
  });
});

describe('Locomotion', () => {
  it('reaches walking speed quickly and stops quickly', () => {
    const walker = new Locomotion();
    const walk = { direction: { x: 1, z: 0 }, speed: PLAYER.walkSpeed, jumpPressed: false };
    for (let i = 0; i < 24; i++) walker.step(walk, true, DT);
    expect(walker.velocity.x).toBeGreaterThan(PLAYER.walkSpeed * 0.95);
    for (let i = 0; i < 24; i++) walker.step(still, true, DT);
    expect(walker.velocity.x).toBeLessThan(0.05);
  });

  it('jumps from the ground but not twice in the air', () => {
    const jumper = new Locomotion();
    jumper.step(jump, true, DT);
    expect(jumper.velocity.y).toBe(PLAYER.jumpSpeed);
    for (let i = 0; i < 20; i++) jumper.step(still, false, DT);
    const before = jumper.velocity.y;
    jumper.step(jump, false, DT);
    expect(jumper.velocity.y).toBeLessThan(before);
  });

  it('forgives a jump pressed just after stepping off an edge', () => {
    const jumper = new Locomotion();
    jumper.step(still, true, DT);
    for (let i = 0; i < 4; i++) jumper.step(still, false, DT);
    jumper.step(jump, false, DT);
    expect(jumper.velocity.y).toBe(PLAYER.jumpSpeed);
  });

  it('remembers a jump pressed just before landing', () => {
    const jumper = new Locomotion();
    for (let i = 0; i < 30; i++) jumper.step(still, false, DT);
    jumper.step(jump, false, DT);
    jumper.step(still, false, DT);
    jumper.step(still, true, DT);
    expect(jumper.velocity.y).toBe(PLAYER.jumpSpeed);
  });

  it('stops rising against a ceiling', () => {
    const jumper = new Locomotion();
    jumper.step(jump, true, DT);
    jumper.resolveVertical(0.1, 0.01);
    expect(jumper.velocity.y).toBe(0);
  });
});

describe('standing on a slope', () => {
  const onSlope = (degrees: number, locomotion = new Locomotion()) =>
    locomotion.isStanding({
      before: true,
      now: true,
      levelness: Math.cos((degrees * Math.PI) / 180),
    });

  it('stays put wherever the ground can be walked on', () => {
    expect(onSlope(0)).toBe(true);
    expect(onSlope(35)).toBe(true);
  });

  it('slides on ground too steep to climb', () => {
    expect(onSlope(60)).toBe(false);
  });

  it('never holds an explorer who is walking', () => {
    const locomotion = new Locomotion();
    locomotion.step({ direction: { x: 1, z: 0 }, speed: 3, jumpPressed: false }, true, 1 / 60);
    expect(onSlope(20, locomotion)).toBe(false);
  });
});
