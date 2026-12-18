import { interactionGroups } from '@react-three/rapier';

const Layer = { Solid: 0, Player: 1, Foliage: 2, PlayerOnly: 3, Camera: 4, Loose: 5 } as const;

/** What a collider *is*. Assign these to `collisionGroups` on colliders. */
export const ColliderGroup = {
  /** Blocks both the explorer and the camera: ground, walls, trunks. */
  solid: interactionGroups([Layer.Solid]),
  /** Slows only the camera: tree canopies you can walk beneath. */
  canopy: interactionGroups([Layer.Foliage]),
  /** Canopies at head height, which the explorer has to walk around. */
  lowCanopy: interactionGroups([Layer.Foliage, Layer.PlayerOnly]),
  /** Blocks only the explorer: the invisible shoreline boundary. */
  playerOnly: interactionGroups([Layer.PlayerOnly]),
  player: interactionGroups([Layer.Player], [Layer.Solid, Layer.PlayerOnly]),
  /** Small things that fall and drift. They rest on what is solid and on each other, and never trip the explorer. */
  loose: interactionGroups([Layer.Loose], [Layer.Solid, Layer.Loose]),
} as const;

/** What a query *looks for*. Pass these to Rapier scene queries. */
export const QueryGroup = {
  playerMovement: interactionGroups([Layer.Player], [Layer.Solid, Layer.PlayerOnly]),
  cameraSolids: interactionGroups([Layer.Camera], [Layer.Solid]),
  cameraFoliage: interactionGroups([Layer.Camera], [Layer.Foliage]),
  lineOfSight: interactionGroups([Layer.Camera], [Layer.Solid]),
} as const;
