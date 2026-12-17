import { ConvexHullCollider } from '@react-three/rapier';
import { useMemo } from 'react';
import type { BufferGeometry } from 'three';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { merge, place, type Placement } from '@/art/geometry';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { SoundSource } from '@/systems/audio/SoundSource';
import type { PlaceDefinition } from '@/systems/dimensions/place';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Find } from '@/systems/inventory/Find';
import { Atmosphere, type AtmosphereSpec } from '@/world/shared/Atmosphere';
import { Boundary } from '@/world/shared/Boundary';
import { Clouds } from '@/world/shared/Clouds';
import { DistantPeaks, type PeaksSpec } from '@/world/shared/DistantPeaks';
import { Ground } from '@/world/shared/Ground';
import { Grove } from '@/world/shared/Grove';
import { Instances, type Instance } from '@/world/shared/Instances';
import { Lantern } from '@/world/shared/Lantern';
import { Motes } from '@/world/shared/Motes';
import { scatterIn } from '@/world/shared/scatter';
import { Seabed } from '@/world/shared/Seabed';
import { Water } from '@/world/shared/Water';
import { isSolid, type ModelPart } from '../formats/model';
import { radians } from '../formats/shared';
import type { WorldData } from '../formats/world';
import { disposableModel, measure, modelGeometry, partGeometry } from './model';
import { isPlant, plantFrom } from './plants';
import { soundscapeFrom } from './sound';
import { landscape } from './terrain';

/** How far away planets and moons hang. */
const SKY_DISTANCE = 390;
/** Eye level is about this high, so nothing needs to be looked up at to be read. */
const COMFORTABLE = 1.5;

/** Everything about a world that can be worked out before anybody goes there. */
export function planWorld(id: string, world: WorldData) {
  const land = landscape(world);
  const { height, distanceToPath, portal } = land;
  const sizes = new Map([...world.models].map(([name, parts]) => [name, measure(parts)]));

  const objects = world.objects.map(({ model, at: [x, z], above, turn, size, read, hum }) => {
    const { radius, bottom, top } = sizes.get(model)!;
    const position = [x, height(x, z) + above, z] as const;
    const middle = Math.min(((bottom + top) / 2) * size, Math.max(bottom * size + 0.1, COMFORTABLE));
    return {
      parts: world.models.get(model)!, position, middle, hum,
      placement: { at: position, rotate: [0, radians(turn), 0], scale: size } satisfies Placement,
      radius: radius * size,
      read: read && { ...read, id: `${id}.${read.id}` },
    };
  });

  const [px, , pz] = portal.position;
  const area = {
    height, distanceToPath,
    within: { x: 0, z: 0, radius: world.radius },
    clear: [
      // In front of the portal, where explorers step out and the camera stands
      { x: px + Math.sin(portal.rotation) * 2, z: pz + Math.cos(portal.rotation) * 2, radius: 5 },
      ...objects.map(({ position: [x, , z], radius }) => ({ x, z, radius })),
    ],
    minHeight: world.water ? world.water.level + 0.25 : undefined,
  };
  const plants = world.plants.map(({ what, colors, count, size, spacing, near, steepest, solid }, index) => ({
    items: scatterIn(near ? { ...area, within: { x: near.at[0], z: near.at[1], radius: near.radius } } : area, {
      seed: index + 1, count, scale: size, spacing, maxSlope: steepest, pathClearance: 1.8,
    }).filter(({ position: [x, , z] }) => Math.hypot(x, z) <= world.radius),
    plant: isPlant(what) ? plantFrom(what, colors) : null,
    parts: world.models.get(what),
    solid,
  }));

  const atmosphere: AtmosphereSpec = {
    sky: world.sky,
    stars: world.sky.stars,
    haze: world.haze,
    sun: { color: world.sun.color, intensity: world.sun.strength },
    ambient: { sky: world.soft.sky, ground: world.soft.ground, intensity: world.soft.strength },
    bodies: world.bodies.map(({ toward, up, ...body }) => ({
      ...body,
      at: [
        Math.sin(radians(toward)) * Math.cos(radians(up)) * SKY_DISTANCE,
        Math.sin(radians(up)) * SKY_DISTANCE,
        -Math.cos(radians(toward)) * Math.cos(radians(up)) * SKY_DISTANCE,
      ],
    })),
  };
  const horizon: PeaksSpec | undefined = world.horizon && { ...world.horizon, distance: [world.radius + 90, world.radius + 160] };
  return { id, world, land, objects, plants, atmosphere, horizon };
}

export type WorldPlan = ReturnType<typeof planWorld>;

/** All the scenery in as few draw calls as possible, with a collider for every solid part. */
function Scenery({ objects }: { objects: WorldPlan['objects'] }) {
  const { solid, glow } = useDisposable(() => {
    const built = objects.map(({ parts, placement }) => ({ ...modelGeometry(parts), placement }));
    const all = (kind: 'solid' | 'glow') => {
      const placed = built.flatMap((model) => (model[kind] ? [place(model[kind] as BufferGeometry, model.placement)] : []));
      return placed.length ? merge(placed) : null;
    };
    const joined = { solid: all('solid'), glow: all('glow') };
    return {
      ...joined,
      dispose: () => {
        joined.solid?.dispose();
        joined.glow?.dispose();
      },
    };
  });
  const hulls = useMemo(() => objects.flatMap(({ parts, placement }) => hullsOf(parts, placement)), [objects]);
  return (
    <>
      {solid && <mesh geometry={solid} material={facetMaterial} castShadow receiveShadow />}
      {glow && <mesh geometry={glow} material={radiantMaterial} />}
      <Solid hulls={hulls} />
    </>
  );
}

function Solid({ hulls }: { hulls: readonly Float32Array[] }) {
  return hulls.map((hull, index) => (
    <ConvexHullCollider key={index} args={[hull]} collisionGroups={ColliderGroup.solid} />
  ));
}

/** The corners of each solid part, where it stands. */
export const hullsOf = (parts: readonly ModelPart[], placement: Placement): Float32Array[] =>
  parts.flatMap((part, index) => {
    if (!isSolid(part)) return [];
    const geometry = place(partGeometry(part, index), placement);
    const corners = Float32Array.from(geometry.getAttribute('position').array);
    geometry.dispose();
    return [corners];
  });

function ScatteredModel({ parts, items, solid }: { parts: readonly ModelPart[]; items: readonly Instance[]; solid: boolean }) {
  const model = useDisposable(() => disposableModel(parts));
  const hulls = useMemo(
    () => (solid ? items.flatMap(({ position: at, yaw, scale }) => hullsOf(parts, { at, rotate: [0, yaw, 0], scale })) : []),
    [parts, items, solid],
  );
  return (
    <>
      {model.solid && <Instances geometry={model.solid} material={facetMaterial} items={items} castShadow receiveShadow />}
      {model.glow && <Instances geometry={model.glow} material={radiantMaterial} items={items} />}
      <Solid hulls={hulls} />
    </>
  );
}

function ModWorld({ plan }: { plan: WorldPlan }) {
  const { id, world, land, objects, plants, atmosphere, horizon } = plan;
  return (
    <>
      <Atmosphere spec={atmosphere} />
      {world.clouds && <Clouds {...world.clouds} />}
      {horizon && <DistantPeaks spec={horizon} />}
      {world.motes && <Motes {...world.motes} />}
      {world.water && <Water level={world.water.level} />}
      {land.seabed !== null && <Seabed depth={land.seabed} />}

      <Ground spec={land.terrain} />
      <Boundary radius={world.radius + (land.seabed === null ? 4 : 1)} />
      <Scenery objects={objects} />
      {plants.map(({ items, plant, parts, solid }, index) => {
        if (items.length === 0) return null;
        if (plant) return <Grove key={index} {...plant} items={items} />;
        return parts && <ScatteredModel key={index} parts={parts} items={items} solid={solid} />;
      })}

      {objects.map(({ read, hum, position, middle, radius }, index) => (
        <group key={index}>
          {hum && <SoundSource loop={hum.loop} level={hum.level} reach={hum.reach} position={position} />}
          {read && (
            <Inspectable
              id={read.id}
              prompt={read.prompt}
              inspection={read}
              position={position}
              focusOffset={[0, middle, 0]}
              // Reach is measured from the middle, which is out of reach inside something wide.
              reach={2.4 + Math.min(radius, 5)}
              bodyRadius={Math.max(0.5, Math.min(radius, 5))}
            >
              {null}
            </Inspectable>
          )}
        </group>
      ))}
      {world.lanterns.map(({ id: name, at: [x, z], above, lit }) => (
        <Lantern key={name} id={`${id}.${name}`} position={[x, land.height(x, z) + above, z]} startsLit={lit} />
      ))}
      {world.finds.map(({ item, at: [x, z], above, turn, floats }) => (
        <Find
          key={item}
          item={item}
          id={`${id}.${item}`}
          position={[x, land.height(x, z) + above, z]}
          rotation={radians(turn)}
          floats={floats}
        />
      ))}
    </>
  );
}

/** Turns a world's data into something portals can open. */
export function worldFrom(id: string, world: WorldData): PlaceDefinition {
  const plan = planWorld(id, world);
  return {
    World: () => <ModWorld plan={plan} />,
    portals: [plan.land.portal],
    waterLevel: world.water?.level,
    soundscape: soundscapeFrom(world.sound, plan.land.height),
  };
}
