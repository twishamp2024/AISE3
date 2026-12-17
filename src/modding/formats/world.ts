import {
  color, dictionary, flag, list, number, object, oneOf, optional, range, text, tuple, whole, withDefault, type Infer,
} from '../format';
import { localName } from '../manifest';
import { sceneryModel, smallModel } from './model';
import { degrees, reference, spot } from './shared';
import { filter, noise, note, pitch } from './sound';

const SURFACES = ['grass', 'sand', 'snow', 'ice', 'stone', 'wood', 'gravel', 'moss'] as const;

const GROUND = object({
  /** Height of the plain, in metres. */
  height: withDefault(number(-2, 10), 1),
  /** Gentle waves across the whole world. */
  rolling: withDefault(object({ height: number(0, 3), width: number(10, 60) }), { height: 0.5, width: 30 }),
  /** A negative height makes a hollow. */
  hills: withDefault(list(object({ at: spot, radius: number(3, 40), height: number(-4, 14) }), 0, 30), []),
  /** Flat places to build on. */
  flats: withDefault(list(object({ at: spot, radius: number(2, 20), height: number(-2, 14) }), 0, 20), []),
  /** A ring of cliffs this high around the edge. Left out, the land slopes into water. */
  ridge: optional(number(8, 30)),
  colors: object({
    main: color,
    /** Scattered over the main one. */
    patches: optional(color),
    path: optional(color),
    /** Wherever the ground is too steep to hold anything. */
    cliff: color,
    shore: optional(color),
    /** Above this height, such as snow on a hill. */
    top: optional(object({ above: number(0, 20), color })),
  }),
});

/** Things made by the game, with the colours each can be given. */
export const PLANTS = {
  pine: { colors: ['pineLight', 'pine'], facets: 70 },
  broadleaf: { colors: ['leafLight', 'leaf'], facets: 270 },
  palm: { colors: ['jungleLeafLight', 'jungleLeaf'], facets: 170 },
  cactus: { colors: ['cactusLight', 'cactus'], facets: 140 },
  'giant-cap': { colors: ['alienCapLight', 'alienCap', 'alienStem'], facets: 140 },
  bush: { colors: ['leafLight', 'grassDeep'], facets: 240 },
  rock: { colors: ['moss', 'stone', 'stoneDark'], facets: 80 },
  grass: { colors: ['grassLight'], facets: 10 },
  flower: { colors: ['petalGold'], facets: 60 },
} as const;

export type PlantName = keyof typeof PLANTS;

const SCATTER = object({
  /** One of the game's plants, or one of this world's own models. */
  what: reference,
  /** For the game's plants only. How many depends on the plant. */
  colors: optional(list(color, 1, 3)),
  count: whole(1, 800),
  size: withDefault(range(0.1, 3), [0.8, 1.2]),
  /** Least distance between two of them. */
  spacing: withDefault(number(0, 20), 0),
  /** Only inside this circle. Left out, they go everywhere. */
  near: optional(object({ at: spot, radius: number(2, 60) })),
  /** How steep the ground may be. 1 is 45 degrees. */
  steepest: withDefault(number(0.05, 1.5), 0.55),
  /** For this world's own models. Plants know whether they are solid. */
  solid: withDefault(flag, false),
});

export const OBJECT = object({
  model: localName,
  at: spot,
  /** Height above the ground beneath `at`. */
  above: withDefault(number(-5, 30), 0),
  /** Degrees about the vertical. */
  turn: withDefault(degrees, 0),
  size: withDefault(number(0.1, 5), 1),
  /** Makes it something to look at. The journal keeps what it says. */
  read: optional(object({
    id: localName,
    prompt: text(50),
    title: text(60),
    text: list(text(500), 1, 6),
  })),
  /** A steady sound that comes from it. */
  hum: optional(object({
    loop: reference,
    level: withDefault(number(0.02, 0.5), 0.25),
    reach: withDefault(number(3, 30), 12),
  })),
});

export const FIND = object({
  item: reference,
  at: spot,
  above: withDefault(number(0, 20), 0.1),
  turn: withDefault(degrees, 0),
  floats: withDefault(flag, false),
});

const SOUND = object({
  /** Layers of wind or distant water. */
  air: withDefault(list(object({
    noise: withDefault(noise, 'pink'),
    filter: withDefault(filter, 'bandpass'),
    pitch,
    level: number(0, 0.4),
    gusts: withDefault(object({ depth: number(0, 1), seconds: number(4, 60) }), { depth: 0.6, seconds: 14 }),
  }), 0, 3), []),
  /** Very slow chords, each melting into the next. */
  chords: list(list(note, 1, 5), 1, 8),
  /** Seconds that each chord lasts. */
  hold: withDefault(number(8, 40), 16),
  chordLevel: withDefault(number(0, 0.08), 0.045),
  /** Lower is softer and darker, in hertz. */
  brightness: withDefault(number(200, 1500), 620),
  /** Short sounds heard now and then. */
  calls: withDefault(list(object({
    voice: reference,
    /** Shortest and longest wait, in seconds. */
    every: range(1, 300),
    level: number(0.005, 0.3),
    echo: withDefault(number(0, 1), 0.3),
    notes: optional(list(note, 1, 16)),
  }), 0, 12), []),
  /** What footsteps sound like on the ground, and on anything standing on it. */
  ground: oneOf(SURFACES),
  built: withDefault(oneOf(SURFACES), 'stone'),
});

export const WORLD = object({
  id: localName,
  name: text(40),
  /** One line beside its portal. */
  description: text(100),
  /** The colour of its portal. */
  accent: color,
  /** Raise this when its shape changes, so nobody resumes inside a new wall. */
  revision: withDefault(whole(1, 9999), 1),
  /** How far from the middle explorers can walk. */
  radius: number(15, 45),
  ground: GROUND,
  water: optional(object({ level: number(-2, 8) })),
  /** Each is a line of points. Plants keep clear of them. */
  paths: withDefault(list(list(spot, 2, 24), 0, 12), []),
  /** The way in and out. `facing` is in degrees: 0 faces south (+z), and 90 faces east (+x). */
  portal: object({ at: spot, height: optional(number(-1, 14)), facing: degrees }),

  sky: object({ top: color, middle: color, horizon: color, stars: withDefault(whole(0, 400), 0) }),
  /** Planets and moons. */
  bodies: withDefault(list(object({
    /** Compass direction from the middle of the world, in degrees: 0 is north, and 90 is east. */
    toward: degrees,
    /** Degrees above the horizon. */
    up: number(5, 85),
    radius: number(4, 60),
    light: color,
    shade: color,
    ring: optional(color),
  }), 0, 5), []),
  haze: object({ color, near: number(15, 150), far: number(60, 450) }),
  sun: object({ color, strength: number(0, 4) }),
  /** Light from the sky and bounced off the ground, so that nothing is ever black. */
  soft: object({ sky: color, ground: color, strength: number(0.4, 3.5) }),
  clouds: optional(object({ light: color, shade: color })),
  /** Specks in the air. Snow falls, dust blows sideways and spores rise. */
  motes: optional(object({
    color,
    count: withDefault(whole(1, 150), 46),
    size: withDefault(number(0.01, 0.08), 0.028),
    drift: withDefault(tuple<[number, number, number]>([number(-3, 3), number(-3, 3), number(-3, 3)], '[x, y, z]'), [0.25, 0, 0]),
  })),
  /** Land on the horizon, which nobody can reach. */
  horizon: optional(object({
    shape: oneOf(['peak', 'mesa', 'spire', 'stack']),
    count: withDefault(whole(3, 40), 24),
    height: range(5, 90),
    light: color,
    shade: color,
    cap: color,
  })),

  models: withDefault(dictionary(localName, sceneryModel, 40), new Map()),
  objects: withDefault(list(OBJECT, 0, 200), []),
  plants: withDefault(list(SCATTER, 0, 24), []),
  /** Hang these from something: the chain reaches 0.7 m above the glass. */
  lanterns: withDefault(list(object({ id: localName, at: spot, above: number(0.5, 12), lit: withDefault(flag, false) }), 0, 4), []),
  /** Things for the bag, left somewhere to be found. */
  finds: withDefault(list(FIND, 0, 12), []),
  /** A tiny model shown above portals that lead here. It takes the accent colour. */
  emblem: optional(smallModel),
  sound: SOUND,
});

export type WorldData = Infer<typeof WORLD>;
export type GroundData = WorldData['ground'];
