import { explorerGlowMaterial, explorerMaterial } from '@/systems/player/explorerMaterial';
import type { GearGeometry, WornMotion } from './equipment';

/** For anything worn. It uses the explorer's own material, so it is hidden with them in first person. */
export const wornMesh = { material: explorerMaterial, castShadow: true, receiveShadow: true } as const;

export function WornGear({ gear }: { gear: GearGeometry }) {
  return (
    <>
      <mesh geometry={gear.solid} {...wornMesh} />
      {gear.glow && <mesh geometry={gear.glow} material={explorerGlowMaterial} />}
    </>
  );
}

/** How far something hanging swings as the explorer walks. `phase` keeps two from swinging together. */
export const swing = ({ speed }: WornMotion, time: number, phase: number) =>
  Math.sin(time * 5.2 + phase) * 0.035 * speed + speed * 0.03;
