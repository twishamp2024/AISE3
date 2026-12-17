import { describe, expect, it } from 'vitest';
import { createRandom } from '@/art/random';
import { PLAYER } from '@/config/player';
import { surfaceAt, type Footing } from '@/systems/audio/footing';
import { makeLoop } from '@/systems/audio/loops';
import { loops, voices } from '@/systems/audio/sounds';
import { gainFor, parseSettings } from '@/systems/audio/soundStore';
import { echoTail, noise, normalise, pitchOf, pluckedString, seamless } from '@/systems/audio/waveforms';
import { ExplorerAnimation } from '@/systems/player/explorerAnimation';
import * as ruins from '@/world/forgotten-ruins/soundscape';
import { COURT } from '@/world/forgotten-ruins/courtyardLayout';
import * as ruinsTerrain from '@/world/forgotten-ruins/terrain';
import * as outpost from '@/world/frozen-outpost/soundscape';
import { CABIN, shelterAt } from '@/world/frozen-outpost/cabinLayout';
import * as outpostTerrain from '@/world/frozen-outpost/terrain';
import * as glade from '@/world/glade/soundscape';
import * as district from '@/world/iron-district/soundscape';
import * as nexus from '@/world/nexus/soundscape';
import * as frontier from '@/world/red-frontier/soundscape';
import * as planet from '@/world/unknown-planet/soundscape';

const RATE = 24_000;
const loudest = (samples: Float32Array) => samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
const strength = (samples: Float32Array) => Math.hypot(...Array.from(samples.subarray(0, 60_000))) / Math.sqrt(Math.min(samples.length, 60_000));

describe('sound made from numbers', () => {
  it('keeps every colour of noise audible, centred and within range', () => {
    for (const color of ['white', 'pink', 'brown'] as const) {
      const samples = noise(color, RATE * 6, createRandom(1));
      expect(loudest(samples)).toBeLessThanOrEqual(1);
      expect(strength(samples)).toBeGreaterThan(0.05);
      expect(Math.abs(samples.reduce((sum, sample) => sum + sample, 0) / samples.length)).toBeLessThan(0.05);
    }
  });

  it('joins the ends of a loop without a click', () => {
    const samples = noise('brown', RATE * 2, createRandom(2));
    const loop = seamless(samples, RATE / 2);
    const steps = Array.from(loop.subarray(1), (sample, index) => Math.abs(sample - loop[index]));
    const seam = Math.abs(loop[0] - loop[loop.length - 1]);
    expect(loop.length).toBe(RATE * 1.5);
    expect(seam).toBeLessThanOrEqual(Math.max(...steps));
  });

  it('lets echoes and strings die away', () => {
    for (const samples of [echoTail(RATE, 2, createRandom(3)), pluckedString(RATE, 220, 2, createRandom(4))]) {
      const end = samples.subarray(samples.length - RATE / 4);
      expect(strength(end)).toBeLessThan(strength(samples.subarray(0, RATE / 4)) * 0.3);
    }
  });

  it('tunes a string to the note asked for', () => {
    const frequency = pitchOf(57);
    expect(frequency).toBeCloseTo(220);
    const samples = pluckedString(RATE, frequency, 1, createRandom(5)).subarray(4000, 12_000);
    const likeness = (lag: number) =>
      samples.subarray(0, 6000).reduce((sum, sample, index) => sum + sample * samples[index + lag], 0);
    const lags = Array.from({ length: 120 }, (_, index) => index + 60);
    const period = lags.reduce((best, lag) => (likeness(lag) > likeness(best) ? lag : best));
    expect(RATE / period).toBeGreaterThan(frequency * 0.98);
    expect(RATE / period).toBeLessThan(frequency * 1.02);
  });

  it('makes every loop finite, repeatable and equally loud', () => {
    for (const { id: name } of loops.all()) {
      const loop = makeLoop(name, 8000, createRandom(6));
      expect(loop.every(Number.isFinite), name).toBe(true);
      expect(loudest(loop), name).toBeCloseTo(0.8);
      const steps = Array.from(loop.subarray(1), (sample, index) => Math.abs(sample - loop[index]));
      expect(Math.abs(loop[0] - loop[loop.length - 1]), name).toBeLessThanOrEqual(Math.max(...steps) + 1e-6);
      expect(makeLoop(name, 8000, createRandom(6))).toEqual(loop);
    }
    expect(normalise(new Float32Array(4), 1)).toEqual(new Float32Array(4));
  });
});

describe('soundscapes', () => {
  const places = { nexus, ruins, frontier, outpost, district, planet, glade };

  it.each(Object.entries(places))('%s stays soft and unhurried', (_, { SOUNDSCAPE }) => {
    expect(SOUNDSCAPE.air.length).toBeGreaterThan(0);
    for (const { level, gusts } of SOUNDSCAPE.air) {
      expect(level).toBeLessThanOrEqual(0.3);
      expect(gusts.seconds).toBeGreaterThanOrEqual(8);
    }
    for (const { level, every: [shortest, longest] } of SOUNDSCAPE.calls) {
      expect(level).toBeLessThanOrEqual(0.15);
      expect(shortest).toBeGreaterThan(1);
      expect(longest).toBeGreaterThan(shortest * 1.8);
    }
    expect(SOUNDSCAPE.pad.hold).toBeGreaterThan(10);
  });

  it.each(Object.entries(places))('%s only calls on sounds that exist', (_, { SOUNDSCAPE }) => {
    for (const { voice } of SOUNDSCAPE.calls) expect(voices.has(voice), voice).toBe(true);
  });

  it.each(Object.entries(places))('%s has no harsh chords', (_, { SOUNDSCAPE }) => {
    for (const chord of SOUNDSCAPE.pad.chords) {
      const [low, next] = chord;
      // Close notes turn muddy in the bass, and neighbours a semitone apart grate.
      expect(next - low).toBeGreaterThanOrEqual(5);
      chord.slice(1).forEach((note, index) => expect(note - chord[index]).toBeGreaterThanOrEqual(2));
    }
  });
});

describe('footsteps', () => {
  const outside = (terrain: (x: number, z: number) => number, footing: Footing, x: number, z: number) =>
    surfaceAt({ footing, portals: [] }, x, terrain(x, z), z, 0);

  it('knows the ground of each place', () => {
    const snow = outpost.SOUNDSCAPE.footing;
    const { LAKE, PORTAL, height } = outpostTerrain;
    expect(outside(height, snow, 10, 10)).toBe('snow');
    expect(surfaceAt({ footing: snow, portals: [] }, LAKE.x, LAKE.height, LAKE.z, 0)).toBe('ice');
    const floor = [CABIN.x, CABIN.height + 0.22, CABIN.z] as const;
    expect(surfaceAt({ footing: snow, portals: [] }, ...floor, shelterAt(...floor))).toBe('wood');
    const [x, y, z] = PORTAL.position;
    expect(surfaceAt({ footing: snow, portals: [PORTAL] }, x, y + 0.38, z, 0)).toBe('stone');
    expect(surfaceAt({ footing: snow, portals: [PORTAL] }, x, y, z - 4, 0)).toBe('snow');

    const jungle = ruins.SOUNDSCAPE.footing;
    expect(outside(ruinsTerrain.height, jungle, 10, 10)).toBe('grass');
    expect(surfaceAt({ footing: jungle, portals: [] }, COURT.x, COURT.y, COURT.z, 0)).toBe('stone');
  });

  it('splashes when wading', () => {
    const place = { footing: glade.SOUNDSCAPE.footing, portals: [], waterLevel: 0 };
    expect(surfaceAt(place, 0, -0.4, 0, 0)).toBe('water');
  });

  it('counts two steps in each stride, and none while standing', () => {
    const animation = new ExplorerAnimation();
    const walk = (speed: number, seconds: number) => {
      const before = animation.footfalls;
      for (let t = 0; t < seconds * 60; t++) animation.update({ speed, grounded: true, verticalSpeed: 0 }, 1 / 60);
      return (animation.footfalls - before) / seconds;
    };
    expect(walk(0, 5)).toBe(0);
    expect(walk(PLAYER.walkSpeed, 20)).toBeGreaterThan(2.5);
    expect(walk(PLAYER.walkSpeed, 20)).toBeLessThan(5);
    expect(walk(PLAYER.runSpeed, 20)).toBeGreaterThan(walk(PLAYER.walkSpeed, 20) - 0.2);
  });
});

describe('sound settings', () => {
  it('survives missing or damaged storage', () => {
    const usual = parseSettings(null);
    expect(usual.muted).toBe(false);
    for (const stored of ['', 'nonsense', 'null', '[]', '{"volume":"loud"}']) expect(parseSettings(stored)).toEqual(usual);
    expect(parseSettings('{"volume":4,"muted":true}')).toEqual({ volume: 1, muted: true });
    expect(parseSettings('{"volume":0.25}')).toEqual({ volume: 0.25, muted: false });
  });

  it('is silent when muted or at zero', () => {
    expect(gainFor({ volume: 1, muted: false })).toBe(1);
    expect(gainFor({ volume: 0, muted: false })).toBe(0);
    expect(gainFor({ volume: 1, muted: true })).toBe(0);
  });
});
