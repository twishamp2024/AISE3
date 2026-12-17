import { ConvexHullCollider, useRapier } from '@react-three/rapier';
import { useMemo } from 'react';
import type { BufferGeometry } from 'three';
import { facetMaterial, radiantMaterial } from '@/art/materials';
import { merge, place, type Placement } from '@/art/geometry';
import { useDisposable } from '@/art/useDisposable';
import { ColliderGroup } from '@/config/collisionGroups';
import { SoundSource } from '@/systems/audio/SoundSource';
import { Inspectable } from '@/systems/interaction/Inspectable';
import { Find } from '@/systems/inventory/Find';
import type { HeightAt } from '@/world/shared/terrainMesh';
import { isSolid, type ModelPart } from '../formats/model';
import { radians } from '../formats/shared';
import type { WorldData } from '../formats/world';
import { measure, modelGeometry, partGeometry } from './model';

/** Eye level is about this high, so nothing needs to be looked up at to be read. */
const COMFORTABLE = 1.5;

/**
 * Where each object stands. `prefix` begins the id of everything that can be
 * read, such as "quiet-orchard:orchard".
 */
export function planObjects(prefix: string, { models, objects }: Pick<WorldData, 'models' | 'objects'>, height: HeightAt) {
  const sizes = new Map([...models].map(([name, parts]) => [name, measure(parts)]));
  return objects.map(({ model, at: [x, z], above, turn, size, read, hum }) => {
    const { radius, bottom, top } = sizes.get(model)!;
    const position = [x, height(x, z) + above, z] as const;
    const middle = Math.min(((bottom + top) / 2) * size, Math.max(bottom * size + 0.1, COMFORTABLE));
    return {
      parts: models.get(model)!, position, middle, hum,
      placement: { at: position, rotate: [0, radians(turn), 0], scale: size } satisfies Placement,
      radius: radius * size,
      read: read && { ...read, id: `${prefix}.${read.id}` },
    };
  });
}

export type PlannedObject = ReturnType<typeof planObjects>[number];

/** The corners of each solid part, where it stands. */
export const hullsOf = (parts: readonly ModelPart[], placement: Placement): Float32Array[] =>
  parts.flatMap((part, index) => {
    if (!isSolid(part)) return [];
    const geometry = place(partGeometry(part, index), placement);
    const corners = Float32Array.from(geometry.getAttribute('position').array);
    geometry.dispose();
    return [corners];
  });

/**
 * The physics engine refuses some slivers, and which ones depends on more than
 * their size. Giving it one it refuses would stop the whole game, so they are
 * tried first. Explorers walk through those that fail.
 */
export function usable(hull: Float32Array, { ColliderDesc }: Pick<ReturnType<typeof useRapier>['rapier'], 'ColliderDesc'>): boolean {
  const raw = ColliderDesc.convexHull(hull)?.shape.intoRaw();
  raw?.free();
  return raw !== undefined;
}

export function Solid({ hulls }: { hulls: readonly Float32Array[] }) {
  const { rapier } = useRapier();
  const sound = useMemo(() => hulls.filter((hull) => usable(hull, rapier)), [hulls, rapier]);
  return sound.map((hull, index) => (
    <ConvexHullCollider key={index} args={[hull]} collisionGroups={ColliderGroup.solid} />
  ));
}

const solidObjects = (objects: readonly PlannedObject[]) => objects.flatMap(({ parts, placement }) => hullsOf(parts, placement));

interface SceneryProps {
  objects: readonly PlannedObject[];
  /** Chooses what can be bumped into. Left out, everything solid is. */
  hulls?: (objects: readonly PlannedObject[]) => readonly Float32Array[];
}

/** All the objects in as few draw calls as possible, with what they say and the sounds they make. */
export function Objects({ objects, hulls: choose = solidObjects }: SceneryProps) {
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
  const hulls = useMemo(() => choose(objects), [objects, choose]);
  return (
    <>
      {solid && <mesh geometry={solid} material={facetMaterial} castShadow receiveShadow />}
      {glow && <mesh geometry={glow} material={radiantMaterial} />}
      <Solid hulls={hulls} />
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
    </>
  );
}

interface FindsProps {
  prefix: string;
  finds: WorldData['finds'];
  height: HeightAt;
}

export function Finds({ prefix, finds, height }: FindsProps) {
  return finds.map(({ item, at: [x, z], above, turn, floats }) => (
    <Find
      key={item}
      item={item}
      id={`${prefix}.${item}`}
      position={[x, height(x, z) + above, z]}
      rotation={radians(turn)}
      floats={floats}
    />
  ));
}
