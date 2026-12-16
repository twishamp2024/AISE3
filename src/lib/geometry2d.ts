export type Line = readonly (readonly [x: number, z: number])[];

export function distanceToLine(x: number, z: number, line: Line): number {
  let nearest = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const dx = bx - ax;
    const dz = bz - az;
    const along = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
    const t = Math.min(1, Math.max(0, along));
    nearest = Math.min(nearest, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return nearest;
}

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Distance to the edge of a rectangle. Negative inside it. */
export function distanceToRect(x: number, z: number, { minX, maxX, minZ, maxZ }: Rect): number {
  const dx = Math.max(minX - x, x - maxX);
  const dz = Math.max(minZ - z, z - maxZ);
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
}
