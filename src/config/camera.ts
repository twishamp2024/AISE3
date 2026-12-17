const degrees = (value: number) => (value * Math.PI) / 180;

/** Units are metres, seconds and radians. */
export const CAMERA = {
  near: 0.1,
  far: 600,

  /** Radians turned per pixel of mouse travel. */
  sensitivity: 0.0022,
  switchDuration: 0.25,

  /**
   * Height of the point both perspectives share: the first-person eye, and the
   * point the third-person camera orbits. Sharing it makes switching a straight
   * dolly along the view direction.
   */
  anchorHeight: 1.56,

  firstPerson: {
    fov: 70,
    minPitch: degrees(-86),
    maxPitch: degrees(86),
  },
  thirdPerson: {
    fov: 58,
    minPitch: degrees(-75),
    maxPitch: degrees(38),
    minDistance: 1.8,
    maxDistance: 10,
    defaultDistance: 5,
    defaultPitch: degrees(-14),
  },

  /** How many times closer the explorer's camera can zoom. */
  maxLens: 5,

  zoomPerWheelPixel: 0.0012,
  zoomSmoothing: 12,

  /** The camera is swept as a ball, so the near plane never cuts into walls. */
  collisionRadius: 0.22,
  /** Rate at which the camera eases back out once an obstruction clears. */
  collisionRecovery: 5,
  /** Rate at which leaves push the camera in. Walls do so at once. */
  foliagePull: 11,

  /** Closer than this, the explorer's body is hidden instead of filling the view. */
  hideBodyWithin: 0.95,

  /** Vertical smoothing, so steps and ledges do not jolt the view. */
  heightSmoothing: 18,
  resetRate: 9,
} as const;
