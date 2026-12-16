/** Live journey values. Mutated every frame, so this is not a React store. */
export const travelState = {
  /** Seconds since the current phase began. */
  elapsed: 0,
  /** Share of the view covered by the vortex. */
  cover: 0,
  /** Set while the explorer should walk forward out of a portal. */
  steppingOut: false,
};
