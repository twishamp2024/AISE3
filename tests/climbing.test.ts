import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PLAYER } from '@/config/player';
import { ClimbPath, nearestSide, turned, walkRound, type Climb } from '@/systems/climbing/climbPath';
import { abandonClimb, beginClimb, catchRope, climbPosition, standingPose, stepClimb } from '@/systems/climbing/climber';
import { climbState, isClimbing } from '@/systems/climbing/climbState';
import { places } from '@/systems/dimensions/catalogue';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { ExplorerAnimation } from '@/systems/player/explorerAnimation';
import { canLook, hasControl } from '@/systems/session/control';
import { useSessionStore } from '@/systems/session/sessionStore';
import { DEPTH, SEAM, WELL_CLIMB } from '@/world/well/passage';

const DT = 1 / 60;

describe('a climb path', () => {
  const path = new ClimbPath([{ at: [0, 0, 2] }, { at: [0, 0, 0.5], tuck: 1 }, { at: [0, -10, 0.5] }]);

  it('keeps its ends exactly where they were put', () => {
    expect(path.length).toBeCloseTo(11.5);
    expect(path.at(0).position).toEqual([0, 0, 2]);
    path.at(path.length).position.forEach((value, axis) => expect(value).toBeCloseTo([0, -10, 0.5][axis]));
  });

  it('never jumps', () => {
    for (let along = 0.02; along <= path.length; along += 0.02) {
      const [a, b] = [path.at(along - 0.02).position, path.at(along).position];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(0.06);
    }
  });

  it('finds the distance to a height', () => {
    expect(path.at(path.alongAt(-5)).position[1]).toBeCloseTo(-5);
    expect(path.alongAt(-99)).toBe(path.length);
  });

  it('can be entered from another side', () => {
    expect(nearestSide([0, Math.PI], 0.4, -2)).toBe(Math.PI);
    const [x, y, z] = turned([0, 1, 2], Math.PI);
    expect([x, y, z].map((value) => Math.round(value * 100) / 100 + 0)).toEqual([0, 1, -2]);
  });
});

describe('walking to the rope', () => {
  it.each([[1.9, 0.1], [-1.9, 0], [0, -2.4], [0.3, 2.6], [1.4, 0.4]])('goes around it from %s, %s', (x, z) => {
    let at = { x, z, arrived: false };
    const closest = Math.min(Math.hypot(x, z), 1.9);
    for (let step = 0; step < 240 && !at.arrived; step++) {
      at = walkRound(at, { x: 0, z: 1.9 }, PLAYER.walkSpeed * DT);
      expect(Math.hypot(at.x, at.z)).toBeGreaterThan(closest - 0.01);
    }
    expect(at.arrived).toBe(true);
  });
});

/** Two places and a rope, with nothing drawn. */
async function arriveIn(place: string, pose = standingPose(WELL_CLIMB, place === 'undermere' ? 'up' : 'down')) {
  usePlaceStore.getState().enter(place, await loadPlace(place), { by: 'resume', pose });
  usePlaceStore.getState().setReady(true);
  const [x, y, z] = pose.position;
  return { position: { x, y, z }, heading: pose.heading };
}

/** Plays a climb to its end. Returns every height passed, measured in the well. */
function climbOn(heading: number, hurried = false): { heights: number[]; places: string[]; seconds: number } {
  const heights: number[] = [];
  const visited: string[] = [];
  let steps = 0;
  while (isClimbing() && steps++ < 60 * 90) {
    const store = usePlaceStore.getState();
    if (!store.ready) store.setReady(true);
    const { run } = climbState;
    const motion = stepClimb(heading, hurried, DT);
    if (!motion) continue;
    heading = motion.heading;
    heights.push(motion.position[1] - run!.origin[1]);
    const { current } = usePlaceStore.getState();
    if (visited.at(-1) !== current) visited.push(current!);
  }
  expect(isClimbing()).toBe(false);
  return { heights, places: visited, seconds: steps * DT };
}

const settled = () => vi.waitFor(() => expect(climbState.run?.beyond).not.toBe('loading'));

describe('the rope in the well', () => {
  beforeEach(() => {
    abandonClimb();
    useSessionStore.setState({ phase: 'exploring' });
  });

  it.each([1, 2])('goes down and up again without a break, time %s', async () => {
    const from = await arriveIn('red-frontier');
    beginClimb(WELL_CLIMB, 'down', from);
    await settled();
    const down = climbOn(from.heading);
    expect(down.places).toEqual(['red-frontier', 'undermere']);

    const below = standingPose(WELL_CLIMB, 'up');
    const [x, y, z] = below.position;
    beginClimb(WELL_CLIMB, 'up', { position: { x, y, z }, heading: 0 });
    await settled();
    const up = climbOn(0);
    expect(up.places).toEqual(['undermere', 'red-frontier']);

    for (const { heights } of [down, up]) {
      for (let i = 1; i < heights.length; i++) expect(Math.abs(heights[i] - heights[i - 1])).toBeLessThan(0.09);
      expect(Math.max(...heights)).toBeGreaterThan(0.4);
    }
    expect(down.heights.at(-1)).toBeCloseTo(-DEPTH, 1);
    expect(up.heights.at(-1)).toBeCloseTo(0, 1);
  });

  it('is quicker with Shift, but never instant', async () => {
    const from = await arriveIn('red-frontier');
    beginClimb(WELL_CLIMB, 'down', from);
    await settled();
    const calm = climbOn(from.heading).seconds;
    await arriveIn('red-frontier');
    beginClimb(WELL_CLIMB, 'down', from);
    await settled();
    const hurried = climbOn(from.heading, true).seconds;
    expect(hurried).toBeLessThan(calm - 2);
    expect(hurried).toBeGreaterThan(6);
    expect(calm).toBeLessThan(25);
  });

  it('holds still while paused', async () => {
    const from = await arriveIn('red-frontier');
    beginClimb(WELL_CLIMB, 'down', from);
    useSessionStore.setState({ phase: 'paused' });
    expect(stepClimb(0, false, DT)).toBeNull();
  });

  it('leaves the player free to look, but not to walk', async () => {
    const from = await arriveIn('red-frontier');
    expect(hasControl()).toBe(true);
    beginClimb(WELL_CLIMB, 'down', from);
    expect([canLook(), hasControl()]).toEqual([true, false]);
  });

  it('brings the explorer back if the world below does not load', async () => {
    const from = await arriveIn('red-frontier');
    const load = vi.spyOn(places.get('undermere'), 'load').mockRejectedValue(new Error('offline'));
    beginClimb(WELL_CLIMB, 'down', from);
    await settled();
    expect(climbState.run!.beyond).toBe('failed');
    const { heights, places: visited } = climbOn(from.heading);
    expect(visited).toEqual(['red-frontier']);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(SEAM - 0.1);
    expect(heights.at(-1)).toBeCloseTo(0, 1);
    load.mockRestore();
  });

  it('is caught by anyone who falls in, from where they are', async () => {
    await arriveIn('red-frontier');
    const [ox, oy, oz] = WELL_CLIMB.top.origin;
    const falling = { position: { x: ox + 0.3, y: oy - 0.6, z: oz - 0.2 }, heading: 0 };
    catchRope(WELL_CLIMB, falling);
    climbPosition()!.forEach((value, axis) =>
      expect(value).toBeCloseTo([falling.position.x, falling.position.y, falling.position.z][axis], 5));
    await settled();
    expect(climbOn(0).places.at(-1)).toBe('undermere');
  });
});

describe('a climb within one place', () => {
  it('never changes the place', async () => {
    const ladder: Climb = {
      id: 'ladder', sides: [0], path: [{ at: [0, 0, 1] }, { at: [0, 0, 0.4] }, { at: [0, -4, 0.4] }, { at: [0, -4, 1] }],
      top: { place: 'nexus', origin: [0, 4, 0] }, bottom: { place: 'nexus', origin: [0, 4, 0] },
    };
    useSessionStore.setState({ phase: 'exploring' });
    await arriveIn('nexus', standingPose(ladder, 'down'));
    beginClimb(ladder, 'down', { position: { x: 0, y: 4, z: 1 }, heading: 0 });
    expect(climbOn(0).places).toEqual(['nexus']);
  });
});

describe('the climbing pose', () => {
  it('reaches up, hand over hand, and lets go again', () => {
    const animation = new ExplorerAnimation();
    const still = { speed: 0, grounded: false, verticalSpeed: 0 };
    const at = (along: number) => {
      let pose = animation.update({ ...still, climb: { along, tuck: 0, reach: 1 } }, DT);
      for (let i = 0; i < 90; i++) pose = animation.update({ ...still, climb: { along, tuck: 0, reach: 1 } }, DT);
      return { left: pose.leftArm, right: pose.rightArm };
    };
    const [one, other] = [at(0.29), at(0.86)];
    expect(Math.min(one.left, one.right, other.left, other.right)).toBeGreaterThan(1.8);
    expect(Math.sign(one.left - one.right)).toBe(-Math.sign(other.left - other.right));
    let pose = animation.update({ ...still, grounded: true }, DT);
    for (let i = 0; i < 120; i++) pose = animation.update({ ...still, grounded: true }, DT);
    expect(Math.abs(pose.leftArm)).toBeLessThan(0.3);
  });
});
