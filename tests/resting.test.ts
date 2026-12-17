import { beforeEach, describe, expect, it } from 'vitest';
import { PLAYER } from '@/config/player';
import { cameraState } from '@/systems/camera/cameraState';
import { useCameraStore } from '@/systems/camera/cameraStore';
import { ExplorerAnimation } from '@/systems/player/explorerAnimation';
import { abandonRest, beginRest, eyesMoved, restAt, standingBeside, standUp, stepRest } from '@/systems/resting/rester';
import { isResting, restState, type Rest } from '@/systems/resting/restState';
import { steerRestView } from '@/systems/resting/restView';
import { canLook, hasControl } from '@/systems/session/control';
import { useSessionStore } from '@/systems/session/sessionStore';
import { LIE, SIT } from '@/world/frozen-outpost/bunkRest';
import { BUNK, CABIN, FLOOR_LIFT, HALF, toCabin, toWorld } from '@/world/frozen-outpost/cabinLayout';

const DT = 1 / 60;
const FLOOR = CABIN.height + FLOOR_LIFT;

/** An explorer with no body, who goes wherever they are moved. */
function explorer(x: number, z: number) {
  const [worldX, worldZ] = toWorld(x, z);
  const me = { position: { x: worldX, y: FLOOR + PLAYER.skin, z: worldZ }, heading: 0, path: [] as number[][] };
  const step = () => {
    const motion = stepRest(me.position, me.heading, DT);
    if (!motion) return null;
    const [toX, y, toZ] = motion.position;
    me.position = { x: toX, y, z: toZ };
    me.heading = motion.heading;
    me.path.push([toX, y, toZ]);
    return motion;
  };
  const wait = (seconds: number) => {
    let last = null as ReturnType<typeof step>;
    for (let i = 0; i < seconds * 60; i++) last = step() ?? last;
    return last;
  };
  return Object.assign(me, { step, wait });
}

beforeEach(() => {
  abandonRest();
  useSessionStore.setState({ phase: 'exploring' });
});

describe.each<[string, Rest]>([['sitting', SIT], ['lying down', LIE]])('%s on the bunk', (_, rest) => {
  const last = rest.spots[rest.spots.length - 1];

  it('gets there without a jump, and stays', () => {
    const me = explorer(-1.5, 1.2);
    beginRest(rest);
    const motion = me.wait(8);
    expect(motion?.posture).toEqual({ settled: 1, recline: last.recline, hips: last.hips });
    expect(me.path.at(-1)).toEqual([...last.position]);
    for (let i = 1; i < me.path.length; i++) {
      const [a, b] = [me.path[i - 1], me.path[i]];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(0.04);
    }
    me.wait(60);
    expect(isResting()).toBe(true);
  });

  it('ends on clear floor beside it', () => {
    const me = explorer(-1.5, 1.2);
    beginRest(rest);
    me.wait(8);
    standUp();
    me.wait(4);
    expect(isResting()).toBe(false);
    expect([me.position.x, me.position.y, me.position.z]).toEqual([...rest.beside]);
    const [x, z] = toCabin(me.position.x, me.position.z);
    expect(x - PLAYER.radius).toBeGreaterThan(BUNK.x + BUNK.width / 2);
    expect(HALF.z - Math.abs(z)).toBeGreaterThan(PLAYER.radius + 0.4);
    expect(me.position.y).toBeGreaterThan(FLOOR);
  });

  it('can be given up at any moment', () => {
    for (const seconds of [0.05, 0.4, 1, 1.6, 2.4]) {
      const me = explorer(-1.5, 1.2);
      beginRest(rest);
      me.wait(seconds);
      standUp();
      me.wait(4);
      expect(isResting()).toBe(false);
      expect(me.position.y).toBeCloseTo(FLOOR + PLAYER.skin, 2);
    }
  });

  it('keeps the body on the bunk and inside the walls', () => {
    const [x, z] = toCabin(last.position[0], last.position[2]);
    expect(Math.abs(x - BUNK.x)).toBeLessThan(BUNK.width / 2);
    expect(Math.abs(z - BUNK.z)).toBeLessThan(BUNK.length / 2);
    expect(last.hips).toBeGreaterThan(BUNK.blanket);
  });
});

describe('resting', () => {
  it('takes walking away, but not looking', () => {
    expect(hasControl()).toBe(true);
    beginRest(SIT);
    expect(hasControl()).toBe(false);
    expect(canLook()).toBe(true);
    abandonRest();
    expect(hasControl()).toBe(true);
  });

  it('holds still while paused', () => {
    const me = explorer(-1.5, 1.2);
    beginRest(LIE);
    me.wait(2);
    const { along } = restState.run!;
    useSessionStore.setState({ phase: 'paused' });
    expect(me.wait(5)).toBeNull();
    expect(restState.run).toMatchObject({ along });
  });

  it('never waits for ever to reach the bunk', () => {
    const [x, z] = toWorld(3, -2);
    beginRest(SIT);
    for (let i = 0; i < 60 * 5; i++) stepRest({ x, y: FLOOR, z }, 0, DT);
    expect(restState.run?.phase).toBe('settling');
  });

  it('is saved as standing beside it', () => {
    expect(standingBeside()).toBeNull();
    const me = explorer(-1.5, 1.2);
    beginRest(LIE);
    me.wait(8);
    expect(standingBeside()?.position).toEqual([...LIE.beside]);
  });

  it('puts the head on the pillow', () => {
    const { posture, position, heading } = restAt(LIE, 2);
    const moved = eyesMoved(posture, heading);
    const [x, z] = toCabin(position[0] + moved.x, position[2] + moved.z);
    expect(x).toBeCloseTo(BUNK.x);
    expect(z).toBeGreaterThan(BUNK.z + 0.4);
    expect(z).toBeLessThan(BUNK.z + BUNK.length / 2);
    expect(eyesMoved(null, 0)).toEqual({ x: 0, y: 0, z: 0 });
  });

  it('poses the body, and leaves nothing behind', () => {
    const animation = new ExplorerAnimation();
    const still = { speed: 0, grounded: true, verticalSpeed: 0 };
    const lying = animation.update({ ...still, rest: restAt(LIE, 2).posture }, DT);
    expect(lying.recline).toBeCloseTo(Math.PI / 2);
    const sitting = animation.update({ ...still, rest: restAt(SIT, 1).posture }, DT);
    expect(sitting.recline).toBe(0);
    expect(sitting.leftThigh).toBeGreaterThan(0.9);
    const standing = animation.update(still, DT);
    expect(standing.recline).toBe(0);
    expect(standing.leftThigh).toBeCloseTo(0);
  });
});

describe('the view while resting', () => {
  const look = (seconds: number, playerLooked = false) => {
    for (let i = 0; i < seconds * 60; i++) steerRestView(playerLooked, false, DT);
  };

  beforeEach(() => {
    useCameraStore.setState({ perspective: 'first' });
    Object.assign(cameraState, { yaw: 0, pitch: 0 });
  });

  it('looks up from the pillow, and level again on the way out', () => {
    beginRest(LIE);
    look(4);
    expect(cameraState.pitch).toBeCloseTo(LIE.views.first.pitch, 2);
    restState.run!.phase = 'rising';
    look(1.7);
    expect(Math.abs(cameraState.pitch)).toBeLessThan(0.05);
  });

  it('lets go once the player looks around, until the perspective changes', () => {
    beginRest(LIE);
    look(0.1, true);
    cameraState.pitch = -0.3;
    look(2);
    expect(cameraState.pitch).toBe(-0.3);
    steerRestView(false, true, DT);
    expect(cameraState.pitch).toBeGreaterThan(-0.3);
  });
});
