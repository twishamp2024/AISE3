/**
 * The colours shared by every place in the game. New dimensions should add
 * their own accents here, so all worlds stay recognisably one family.
 */
export const PALETTE = {
  // Sky and air
  skyTop: '#4f9db5',
  skyMiddle: '#9fd3cf',
  skyHorizon: '#fbe0bb',
  haze: '#f1dcc0',
  cloud: '#fff6e8',
  cloudShade: '#cfe0dd',
  sunlight: '#ffedcf',
  skylight: '#cdeaf2',
  groundlight: '#b9b59a',

  // Ground
  grass: '#86b968',
  grassLight: '#a9cc74',
  grassDeep: '#5f9f70',
  sand: '#ecd7a2',
  path: '#dcc08b',
  cliff: '#978fa6',
  seabed: '#4c93a0',
  water: '#57b9c2',

  // Plants
  pine: '#2d7a70',
  pineLight: '#40937f',
  leaf: '#78b558',
  leafLight: '#9cc865',
  coral: '#ee8a64',
  coralLight: '#f6a877',
  trunk: '#7b594d',
  petalWhite: '#fff3df',
  petalGold: '#f7c85c',
  petalViolet: '#a48fd0',

  // Stone
  stone: '#bab1bf',
  stoneDark: '#8d8599',
  moss: '#8fae74',
  rune: '#8ff0dc',

  // Made things
  wood: '#a9774f',
  woodDark: '#7d5642',
  canvas: '#f2e2c0',
  canvasShade: '#e2866a',
  rope: '#d9c08e',
  brass: '#e3ad4f',
  iron: '#4b5366',
  glass: '#bfeaf0',
  ember: '#ffb347',
  flame: '#ff8a4c',

  // Portals and their holograms
  gate: '#4a6b78',
  gateShade: '#34505e',
  gateEdge: '#7f9ea3',
  hologramGlass: '#1c4350',

  // The explorer
  jacket: '#e8a33f',
  jacketShade: '#c97f33',
  trousers: '#4f4a73',
  boots: '#6a4638',
  scarf: '#2f9c95',
  pack: '#6f8f5a',
  packShade: '#557046',
  skin: '#d79a73',
  hair: '#4a2f2c',
  hat: '#b98a5b',
  ink: '#2b2733',

  // Distance
  mountain: '#8aabba',
  mountainShade: '#7594ab',
  snow: '#f7efe6',
  moon: '#f6dcc3',
  moonShade: '#b7c9cf',
  giant: '#eda98a',
  giantShade: '#a9c1c9',
  giantRing: '#f8e4c4',

  // The Nexus
  duskTop: '#23345f',
  duskMiddle: '#6a6fa8',
  duskHorizon: '#f2b5a4',
  duskHaze: '#b99bb5',
  nexusTile: '#587486',
  nexusTileDark: '#456073',
  nexusPath: '#a9c3c0',
  nexusRock: '#5b5878',
  nexusRockDark: '#433f60',

  // Forgotten Ruins
  jungle: '#5f9e54',
  jungleLight: '#86b956',
  jungleDeep: '#3c7f55',
  jungleLeaf: '#3f8f4f',
  jungleLeafLight: '#6db354',
  jungleSky: '#63b0a4',
  jungleMist: '#dcebc4',
  templeStone: '#c9bd9f',
  templeShade: '#9b8f7d',
  templeDeep: '#776d63',

  // Red Frontier
  rust: '#cf7448',
  rustLight: '#e6985f',
  rustDeep: '#a9543d',
  mesa: '#c2603f',
  mesaLight: '#eaa06a',
  desertTop: '#4f9aa8',
  desertMiddle: '#f0bf8d',
  desertHorizon: '#ffd9a0',
  adobe: '#f0c596',
  adobeShade: '#c98b63',
  adobeFloor: '#b97a58',
  turquoise: '#3fa39b',
  cactus: '#5c9468',
  cactusLight: '#83b374',

  // Frozen Outpost
  snowField: '#eaf3f5',
  snowBlue: '#c9dfea',
  snowShade: '#a7c6da',
  ice: '#9fd8ea',
  iceLight: '#c7edf4',
  frostTop: '#5b88b5',
  frostMiddle: '#a9cfe0',
  frostHorizon: '#f5dfe0',
  frostRock: '#7f90a8',

  // Iron District
  yard: '#8b8077',
  yardLight: '#a3968a',
  yardDark: '#6c645f',
  yardPath: '#c2ad93',
  slag: '#5d5658',
  limewash: '#d6c8b0',
  brick: '#b0654c',
  brickDark: '#864a3d',
  steel: '#7b8894',
  steelDark: '#555f6b',
  rustedSteel: '#b8713f',
  smogTop: '#6d8592',
  smogMiddle: '#d3ad8c',
  smogHorizon: '#f6cf97',
  lamp: '#ffd98a',

  // Unknown Planet
  alienSoil: '#7a5ba6',
  alienSoilLight: '#9b74bd',
  alienSoilDeep: '#573f87',
  alienRock: '#3f7f8c',
  alienRockLight: '#62adaa',
  alienCap: '#f2719b',
  alienCapLight: '#ff9fb0',
  alienStem: '#e8d5c9',
  alienGlow: '#a5ffd6',
  alienTop: '#2c2f6b',
  alienMiddle: '#8f5fae',
  alienHorizon: '#ffb59c',
  /** What the planet's unknown builders worked in. */
  builder: '#655b9e',
  builderLight: '#786db0',
  builderDeep: '#4a4180',
  builderPearl: '#d3c8ea',
  podHull: '#e9e4da',
  podTrim: '#e8824f',

  // Undermere
  mereRock: '#4a5590',
  mereRockLight: '#6b7cb8',
  mereRockDeep: '#343a6e',
  mereRoof: '#3d4580',
  merePath: '#a79cc0',
  mereMoss: '#3f8a92',
  mereMossLight: '#62b5ab',
  mereWater: '#2f9aa8',
  mereGlow: '#8ff5e2',
  mereAmber: '#ffc670',
  mereAmberDeep: '#e8925a',
  mereClay: '#c79080',
  mereClayShade: '#9c6b74',
  mereRoot: '#8a6a6c',
  mereMoon: '#fff0c4',
  shaftDark: '#262440',
} as const;

export type PaletteColor = (typeof PALETTE)[keyof typeof PALETTE];
