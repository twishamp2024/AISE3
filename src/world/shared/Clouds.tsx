import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, IcosahedronGeometry, type Group } from 'three';
import { merge, paint, place, roughen, type FacetInfo } from '@/art/geometry';
import { backdropMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { smoothstep } from '@/lib/math';
import { Instances, type Instance } from './Instances';

const COUNT = 16;

/** Painted shading keeps the undersides airy, whatever the ground looks like. */
const cloudColor =
  (light: string, shade: string) =>
  ({ normal }: FacetInfo) =>
    new Color(shade).lerp(new Color(light), smoothstep(-0.7, 0.5, normal.y));

function buildCloud(light: string, shade: string) {
  const puffs: [x: number, y: number, z: number, size: number][] = [
    [0, 0, 0, 5],
    [5.5, -0.8, 1, 3.8],
    [-5.2, -0.6, -0.6, 4],
    [9.4, -1.6, 0, 2.3],
    [-9, -1.5, 0.8, 2.5],
    [1.5, 1.8, -2, 3.6],
  ];
  return merge(
    puffs.map(([x, y, z, size], index) =>
      place(paint(roughen(new IcosahedronGeometry(size, 1), 0.5, index), cloudColor(light, shade), 0.01), {
        at: [x, y, z],
        scale: [1, 0.6, 1],
      }),
    ),
  );
}

function placeClouds(): Instance[] {
  const random = createRandom(77);
  return Array.from({ length: COUNT }, (_, index) => {
    const angle = ((index + random() * 0.7) / COUNT) * Math.PI * 2;
    const distance = 85 + random() * 95;
    return {
      position: [Math.cos(angle) * distance, 38 + random() * 26, Math.sin(angle) * distance],
      yaw: random() * Math.PI * 2,
      scale: 0.8 + random() * 1.1,
      tint: 1,
    };
  });
}

/** Clouds drifting slowly overhead. */
export function Clouds({
  light = PALETTE.cloud,
  shade = PALETTE.cloudShade,
}: {
  light?: string;
  shade?: string;
}) {
  const group = useRef<Group>(null);
  const geometry = useDisposable(() => buildCloud(light, shade));
  const items = useMemo(placeClouds, []);

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.004;
  });

  return (
    <group ref={group}>
      <Instances geometry={geometry} material={backdropMaterial} items={items} />
    </group>
  );
}
