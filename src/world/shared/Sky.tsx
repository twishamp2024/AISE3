import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Color, IcosahedronGeometry, OctahedronGeometry, RingGeometry, Vector3 } from 'three';
import type { BufferGeometry, Group } from 'three';
import { merge, paint, place, roughen, type FacetInfo } from '@/art/geometry';
import { backdropMaterial } from '@/art/materials';
import { createRandom } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { smoothstep } from '@/lib/math';
import type { AtmosphereSpec } from './Atmosphere';
import { SUN_DIRECTION } from './SunLight';

const RADIUS = 480;

/** A planet or moon, far out of reach. */
export interface CelestialBody {
  at: readonly [number, number, number];
  radius: number;
  light: string;
  shade: string;
  ring?: string;
  /** Corner displacement, for small lumpy moons. */
  rough?: number;
}

const mix = (from: string, to: string, t: number) => new Color(from).lerp(new Color(to), t);

/** Backdrop objects ignore the lights, so their shading is painted on. */
const sunlit =
  (light: string, shade: string) =>
  ({ normal }: FacetInfo) =>
    mix(shade, light, smoothstep(-0.25, 0.75, normal.dot(SUN_DIRECTION)));

function buildBody({ at, radius, light, shade, ring, rough = 0 }: CelestialBody) {
  const detail = radius > 20 ? 2 : 1;
  const globe = roughen(new IcosahedronGeometry(radius, detail), rough, 4);
  const parts = [paint(globe, sunlit(light, shade), 0.015)];
  if (ring) {
    const band = paint(new RingGeometry(radius * 1.3, radius * 1.8, 30, 1), ring, 0.02);
    parts.push(place(band, { rotate: [1.28, 0.28, 0] }));
  }
  return parts.map((part) => place(part, { at }));
}

function buildStars(count: number): BufferGeometry[] {
  const random = createRandom(404);
  return Array.from({ length: count }, () => {
    const angle = random() * Math.PI * 2;
    const height = 0.12 + random() * 0.85;
    const flat = Math.sqrt(1 - height * height);
    const at = new Vector3(Math.cos(angle) * flat, height, Math.sin(angle) * flat);
    return place(paint(new OctahedronGeometry(0.5 + random() ** 3 * 1.6), '#fdf3dc', 0.04), {
      at: at.multiplyScalar(RADIUS * 0.9).toArray(),
    });
  });
}

interface SkyProps {
  colors: AtmosphereSpec['sky'];
  bodies?: readonly CelestialBody[];
  stars?: number;
}

/** A faceted sky dome, with any planets, moons and stars in front of it. */
export function Sky({ colors, bodies = [], stars = 0 }: SkyProps) {
  const group = useRef<Group>(null);
  const geometry = useDisposable(() =>
    merge([
      paint(
        new IcosahedronGeometry(RADIUS, 12),
        ({ center }) => {
          const height = center.y / RADIUS;
          return height < 0.3
            ? mix(colors.horizon, colors.middle, smoothstep(0, 0.3, height))
            : mix(colors.middle, colors.top, smoothstep(0.3, 0.95, height));
        },
        0.006,
      ),
      ...buildStars(stars),
      ...bodies.flatMap(buildBody),
    ]),
  );

  // Following the camera keeps the sky out of reach.
  useFrame(({ camera }) => group.current?.position.set(camera.position.x, 0, camera.position.z));

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={backdropMaterial} frustumCulled={false} />
    </group>
  );
}
