import { Color, DoubleSide, ShaderMaterial } from 'three';

/** The swirling facets inside a portal. `energy` runs from 0 (calm) to 1. */
export function createEnergyMaterial(accent: string): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      time: { value: 0 },
      energy: { value: 0 },
      accent: { value: new Color(accent) },
      deep: { value: new Color(accent).multiplyScalar(0.22) },
      glow: { value: new Color(accent).lerp(new Color('#ffffff'), 0.75) },
    },
    vertexShader: /* glsl */ `
      attribute float shade;
      uniform float time;
      uniform float energy;
      varying float vShade;
      varying float vRadius;

      void main() {
        float radius = length(position.xy) / 1.5;
        // The middle turns further than the rim, which winds the facets up.
        float twist = (1.0 - radius) * (1.1 + energy * 2.4 + sin(time * 0.6) * 0.25);
        float c = cos(twist);
        float s = sin(twist);
        vec3 p = vec3(mat2(c, s, -s, c) * position.xy, 0.0);
        float ripple = sin(radius * 9.0 - time * (2.2 + energy * 3.0));
        p.z = ripple * 0.06 * (1.0 - radius) - (1.0 - radius) * (0.18 + energy * 0.5);
        vShade = shade;
        vRadius = radius;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float time;
      uniform float energy;
      uniform vec3 accent;
      uniform vec3 deep;
      uniform vec3 glow;
      varying float vShade;
      varying float vRadius;

      void main() {
        float pulse = 0.5 + 0.5 * sin(vShade * 40.0 + time * (1.0 + energy * 3.0));
        vec3 color = mix(deep, accent, vShade * 0.65 + pulse * 0.35);
        color = mix(color, glow, smoothstep(0.75 - energy * 0.5, 1.0, pulse * vShade + energy * 0.35));
        color = mix(color, glow, (1.0 - smoothstep(0.0, 0.25 + energy * 0.6, vRadius)) * (0.5 + energy * 0.5));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
