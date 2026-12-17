import { useMemo } from 'react';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { useDisposable } from '@/art/useDisposable';
import type { PlaceDefinition } from '@/systems/dimensions/place';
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
import type { ModelPart } from '../formats/model';
import { radians } from '../formats/shared';
import type { WorldData } from '../formats/world';
import { disposableModel } from './model';
import { isPlant, plantFrom } from './plants';
import { soundscapeFrom } from './sound';
import { landscape } from './terrain';
import { Finds, hullsOf, Objects, planObjects, Solid } from './things';

/** How far away planets and moons hang. */
const SKY_DISTANCE = 390;

/** Everything about a world that can be worked out before anybody goes there. */
export function planWorld(id: string, world: WorldData) {
  const land = landscape(world);
  const { height, distanceToPath, portal } = land;
  const objects = planObjects(id, world, height);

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
      <Objects objects={objects} />
      {plants.map(({ items, plant, parts, solid }, index) => {
        if (items.length === 0) return null;
        if (plant) return <Grove key={index} {...plant} items={items} />;
        return parts && <ScatteredModel key={index} parts={parts} items={items} solid={solid} />;
      })}

      {world.lanterns.map(({ id: name, at: [x, z], above, lit }) => (
        <Lantern key={name} id={`${id}.${name}`} position={[x, land.height(x, z) + above, z]} startsLit={lit} />
      ))}
      <Finds prefix={id} finds={world.finds} height={land.height} />
    </>
  );
}

/** Turns a world's data into something portals can open. */
export function worldFrom(id: string, world: WorldData): PlaceDefinition {
  const plan = planWorld(id, world);
  return {
    World: () => <ModWorld plan={plan} />,
    portals: [plan.land.portal],
    height: plan.land.height,
    waterLevel: world.water?.level,
    soundscape: soundscapeFrom(world.sound, plan.land.height),
  };
}
