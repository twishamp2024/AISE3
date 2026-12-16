import { useMemo } from 'react';
import { facetMaterial } from '@/art/materials';
import { PALETTE } from '@/art/palette';
import { useDisposable } from '@/art/useDisposable';
import { Instances } from '@/world/shared/Instances';
import { RockColliders, TreeColliders } from '@/world/shared/plantColliders';
import {
  broadleafGeometry,
  bushGeometry,
  flowerGeometry,
  grassGeometry,
  pineGeometry,
  rockGeometry,
} from '@/world/shared/plantGeometry';
import { scatter } from './scatter';

function growGlade() {
  const pines = scatter({ seed: 11, count: 72, spacing: 3, scale: [0.8, 1.35], avoidDistance: 0 });
  const broadleaves = scatter({
    seed: 12, count: 38, spacing: 4.2, scale: [0.85, 1.3], avoid: pines, avoidDistance: 3.2,
  });
  const trees = [...pines, ...broadleaves];
  const coral = scatter({
    seed: 13, count: 15, spacing: 6, scale: [0.9, 1.35], avoid: trees, avoidDistance: 3.2,
  });
  const allTrees = [...trees, ...coral];
  const rocks = scatter({
    seed: 14, count: 44, spacing: 2.5, scale: [0.25, 1.25], minHeight: 0.1, maxSlope: 1,
    pathClearance: 2.4, sink: 0.15, avoid: allTrees, avoidDistance: 1.8,
  });
  const bushes = scatter({
    seed: 15, count: 70, spacing: 1.5, scale: [0.7, 1.5], avoid: allTrees, avoidDistance: 1.1,
  });
  const meadow = { pathClearance: 1.3, landmarkMargin: -3, sink: 0.04 };
  return {
    pines,
    broadleaves,
    coral,
    rocks,
    bushes,
    grass: scatter({ ...meadow, seed: 16, count: 3000, scale: [0.7, 1.7] }),
    whiteFlowers: scatter({ ...meadow, seed: 17, count: 130, scale: [0.8, 1.4] }),
    violetFlowers: scatter({ ...meadow, seed: 18, count: 110, scale: [0.8, 1.4] }),
  };
}

function buildGeometry() {
  const parts = {
    pine: pineGeometry(),
    broadleaf: broadleafGeometry(PALETTE.leafLight, PALETTE.leaf),
    coral: broadleafGeometry(PALETTE.coralLight, PALETTE.coral),
    bush: bushGeometry(),
    rock: rockGeometry(),
    grass: grassGeometry(),
    whiteFlower: flowerGeometry(PALETTE.petalWhite),
    violetFlower: flowerGeometry(PALETTE.petalViolet),
  };
  return { ...parts, dispose: () => Object.values(parts).forEach((part) => part.dispose()) };
}

export function Plants() {
  const geometry = useDisposable(buildGeometry);
  const glade = useMemo(growGlade, []);
  const solid = { material: facetMaterial, castShadow: true, receiveShadow: true };
  const soft = { material: facetMaterial, receiveShadow: true };

  return (
    <>
      <Instances geometry={geometry.pine} items={glade.pines} {...solid} />
      <Instances geometry={geometry.broadleaf} items={glade.broadleaves} {...solid} />
      <Instances geometry={geometry.coral} items={glade.coral} {...solid} />
      <Instances geometry={geometry.bush} items={glade.bushes} {...solid} />
      <Instances geometry={geometry.rock} items={glade.rocks} {...solid} />
      <Instances geometry={geometry.grass} items={glade.grass} {...soft} />
      <Instances geometry={geometry.whiteFlower} items={glade.whiteFlowers} {...soft} />
      <Instances geometry={geometry.violetFlower} items={glade.violetFlowers} {...soft} />

      <TreeColliders items={glade.pines} kind="pine" />
      <TreeColliders items={glade.broadleaves} kind="broadleaf" />
      <TreeColliders items={glade.coral} kind="broadleaf" />
      <RockColliders items={glade.rocks} geometry={geometry.rock} />
    </>
  );
}
