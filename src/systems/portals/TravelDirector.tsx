import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { Vector3 } from 'three';
import { FrameOrder } from '@/config/frameOrder';
import { lerp } from '@/lib/math';
import { cameraShot, cutShot } from '@/systems/camera/cameraShot';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { coverAt, nextPhase, pullAt } from './journey';
import { PORTAL } from './portalLayout';
import { travelState } from './travelState';
import { useTravelStore, type ActivePortal, type TravelPhase } from './travelStore';
import { Vortex } from './Vortex';

/** How long the explorer walks forward when leaving a portal, in seconds. */
const STEP_OUT_TIME = 1;
/** The camera stops just short of the portal's surface. */
const CLOSEST = 0.55;

const UP = new Vector3(0, 1, 0);

/** Frames the portal from the front, `distance` metres away. */
function framePortal({ placement }: ActivePortal, distance: number): void {
  cameraShot.active = true;
  cameraShot.yaw = placement.rotation;
  cameraShot.position
    .set(0, PORTAL.centerHeight, distance)
    .applyAxisAngle(UP, placement.rotation)
    .add(new Vector3(...placement.position));
}

/** Moves a journey through its phases and swaps places behind the vortex. */
export function TravelDirector() {
  const last = useMemo(() => ({ phase: 'idle' as TravelPhase, readyFor: null as number | null }), []);

  useEffect(() => cutShot, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const travel = useTravelStore.getState();

    if (travel.phase !== last.phase) {
      last.phase = travel.phase;
      last.readyFor = null;
      travelState.elapsed = 0;
    } else {
      travelState.elapsed += dt;
    }
    const { elapsed } = travelState;

    if (travel.phase === 'choosing' && travel.portal) {
      framePortal(travel.portal, PORTAL.shotDistance);
    } else if (travel.phase === 'departing' && travel.portal) {
      framePortal(travel.portal, lerp(PORTAL.shotDistance, CLOSEST, pullAt(elapsed)));
    } else if (travel.phase === 'crossing') {
      last.readyFor = crossOver(last.readyFor, dt);
    } else {
      cameraShot.active = false;
    }

    travelState.cover = coverAt(travel.phase, elapsed, travelState.cover, dt);
    travelState.steppingOut = travel.phase === 'arriving' && elapsed < STEP_OUT_TIME;

    const next = nextPhase({ phase: travel.phase, elapsed, readyFor: last.readyFor });
    if (next) travel.setPhase(next);
  }, FrameOrder.travel);

  return <Vortex />;
}

/**
 * Enters the destination once it has downloaded, then counts how long it has
 * been ready. The vortex hides everything that happens here.
 */
function crossOver(readyFor: number | null, dt: number): number | null {
  const { portal, selected, loaded } = useTravelStore.getState();
  const { current, ready, enter } = usePlaceStore.getState();
  if (!portal || !selected || !loaded) return null;
  if (current !== selected) {
    cutShot();
    enter(selected, loaded, { by: 'portal', from: portal.place });
    return null;
  }
  return ready ? (readyFor ?? 0) + dt : null;
}
