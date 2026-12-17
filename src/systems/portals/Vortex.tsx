import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial, type Mesh } from 'three';
import { hashPoint } from '@/art/random';
import { useDisposable } from '@/art/useDisposable';
import { placeInfo } from '@/systems/dimensions/catalogue';
import { JOURNEY } from './journey';
import { travelState } from './travelState';
import { useTravelStore } from './travelStore';

const RADIUS = 4;
const SIDES = 11;
const RING_GAP = 2.6;
/** The pattern repeats after this many rings, so scrolling never shows a seam. */
const REPEAT = 6;
const RINGS = 30;
const TWIST_PER_RING = 0.22;
const SPEED = 17;

function buildTunnel(): BufferGeometry {
  const corners: number[] = [];
  const traits: number[] = [];

  const corner = (ring: number, side: number): [number, number, number] => {
    const wrapped = side % SIDES;
    const jitter = hashPoint(ring % REPEAT, wrapped, 0, 61);
    const angle = (side / SIDES) * Math.PI * 2 + ring * TWIST_PER_RING + jitter * 0.1;
    const radius = RADIUS * (1 + hashPoint(ring % REPEAT, wrapped, 1, 62) * 0.16);
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, (REPEAT - ring) * RING_GAP];
  };
  // Every facet gets a reveal order, a shade and a turn to change colour.
  const add = (ring: number, side: number, half: number, ...points: [number, number, number][]) => {
    const trait = (seed: number) => hashPoint(ring % REPEAT, side, half, seed) * 0.5 + 0.5;
    const values = [trait(71), trait(72), trait(73)];
    for (const point of points) {
      corners.push(...point);
      traits.push(...values);
    }
  };

  // The far end is drawn first, as the tunnel ignores depth.
  for (let side = 0; side < SIDES; side++) {
    const [x1, y1, z] = corner(RINGS, side);
    const [x2, y2] = corner(RINGS, side + 1);
    add(RINGS, side, 2, [0, 0, z], [x1, y1, z], [x2, y2, z]);
  }
  for (let ring = RINGS - 1; ring >= 0; ring--) {
    for (let side = 0; side < SIDES; side++) {
      const [a, b] = [corner(ring, side), corner(ring, side + 1)];
      const [c, d] = [corner(ring + 1, side), corner(ring + 1, side + 1)];
      add(ring, side, 0, a, b, c);
      add(ring, side, 1, b, d, c);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  geometry.setAttribute('traits', new BufferAttribute(new Float32Array(traits), 3));
  return geometry;
}

const createTunnelMaterial = () =>
  new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      cover: { value: 0 },
      progress: { value: 0 },
      from: { value: new Color() },
      to: { value: new Color() },
      glow: { value: new Color() },
    },
    vertexShader: /* glsl */ `
      attribute vec3 traits;
      varying vec3 vTraits;
      varying float vDepth;

      void main() {
        vTraits = traits;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float cover;
      uniform float progress;
      uniform vec3 from;
      uniform vec3 to;
      uniform vec3 glow;
      varying vec3 vTraits;
      varying float vDepth;

      void main() {
        // The world breaks into facets: each one has its own moment to appear.
        if (vTraits.x * 0.98 >= cover) discard;
        vec3 color = mix(from, to, step(vTraits.z * 0.9 + 0.05, progress));
        color *= 0.3 + vTraits.y * 0.75;
        color = mix(color, glow, smoothstep(14.0, 58.0, vDepth));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

const prefersCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The tunnel between worlds. It surrounds the camera and lives outside any
 * place, so it keeps moving while one world is swapped for another.
 */
export function Vortex() {
  const mesh = useRef<Mesh>(null);
  const geometry = useDisposable(buildTunnel);
  const material = useDisposable(createTunnelMaterial);
  const motion = useMemo(() => ({ scroll: 0, spin: 0 }), []);

  useFrame(({ camera }, delta) => {
    const { cover, elapsed } = travelState;
    if (!mesh.current) return;
    mesh.current.visible = cover > 0;
    if (cover === 0) return;

    const dt = Math.min(delta, 0.05) * (prefersCalm() ? 0.12 : 1);
    motion.scroll += dt * SPEED;
    motion.spin += dt * 0.5;
    const length = REPEAT * RING_GAP;
    const repeats = Math.floor(motion.scroll / length);

    mesh.current.position.copy(camera.position);
    mesh.current.quaternion.copy(camera.quaternion);
    // Undo the twist gained by each repeat, so the seam lines up.
    mesh.current.rotateZ(motion.spin + repeats * REPEAT * TWIST_PER_RING);
    mesh.current.translateZ(motion.scroll - repeats * length);

    const { phase, portal, selected } = useTravelStore.getState();
    const { uniforms } = material;
    uniforms.cover.value = cover;
    if (portal && selected) {
      uniforms.from.value.set(placeInfo(portal.place).accent);
      uniforms.to.value.set(placeInfo(selected).accent);
      uniforms.glow.value.copy(uniforms.to.value).lerp(new Color('#ffffff'), 0.7);
    }
    uniforms.progress.value =
      phase === 'departing' ? 0 : phase === 'crossing' ? elapsed / JOURNEY.crossMinimum : 1;
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={1000}
      visible={false}
    />
  );
}
