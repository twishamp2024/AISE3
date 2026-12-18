import { useFrame } from '@react-three/fiber';
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
  type RapierCollider,
  type RapierRigidBody,
} from '@react-three/rapier';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Group } from 'three';
import { ColliderGroup, QueryGroup } from '@/config/collisionGroups';
import { FrameOrder } from '@/config/frameOrder';
import { PHYSICS_TIMESTEP, PLAYER } from '@/config/player';
import { dampAngle, lerp, smoothstep } from '@/lib/math';
import { climbPosition, stepClimb } from '@/systems/climbing/climber';
import { climbState, isClimbing } from '@/systems/climbing/climbState';
import { cameraState, resetView } from '@/systems/camera/cameraState';
import { useCameraStore } from '@/systems/camera/cameraStore';
import { input } from '@/systems/input/inputManager';
import type { Pose } from '@/systems/dimensions/place';
import { isUsing } from '@/systems/inventory/bagStore';
import { travelState } from '@/systems/portals/travelState';
import { abandonRest, eyesMoved, standUp, stepRest } from '@/systems/resting/rester';
import { isResting, restState } from '@/systems/resting/restState';
import { canLook as hasControlOfView, hasControl } from '@/systems/session/control';
import { ExplorerModel } from './ExplorerModel';
import { headingOf, Locomotion, moveDirection } from './locomotion';
import { playerState } from './playerState';
import { groundLevelness, useCharacterController } from './useCharacterController';

interface PlayerProps {
  spawn: Pose;
  /** Height of the water surface, if this place has any to wade through. */
  waterLevel?: number;
  /** For a place that goes deeper than `PLAYER.respawnBelow`: below this, the explorer has fallen out of it. */
  respawnBelow?: number;
}

const STANDING_STILL = { x: 0, z: 0 };
const NO_MOVEMENT = { x: 0, y: 0, z: 0 };

/** After a long frame, a climb carries on from where it was instead of leaping ahead. */
const MOST_CLIMB_STEPS = 4;

/** Pace for walking out of a portal, as a share of walking speed. */
const STEP_OUT_PACE = 0.75;

/** How quickly the eyes follow the head down to a seat, as a rate. */
const EYE_RATE = 14;

/** Wading slows the explorer gradually, from ankle to waist depth. */
function wadingFactor(feetHeight: number, waterLevel: number | undefined): number {
  if (waterLevel === undefined) return 1;
  return lerp(1, PLAYER.wadingSpeedFactor, smoothstep(0.25, 0.9, waterLevel - feetHeight));
}

/** The one player entity. Both perspectives share its body and movement. */
export function Player({ spawn, waterLevel, respawnBelow = PLAYER.respawnBelow }: PlayerProps) {
  const body = useRef<RapierRigidBody>(null);
  const collider = useRef<RapierCollider>(null);
  const visual = useRef<Group>(null);
  const controller = useCharacterController();
  const locomotion = useMemo(() => new Locomotion(), []);
  const climbSteps = useRef(0);
  // Someone arriving on a rope is already partway along it, not yet at `spawn`.
  const [entry] = useState(() => climbPosition() ?? spawn.position);

  useEffect(() => {
    playerState.body = body.current;
    playerState.position.set(...entry);
    playerState.speed = 0;
    if (!isClimbing()) {
      playerState.heading = spawn.heading;
      playerState.grounded = true;
      resetView(spawn.heading);
    }
    return () => {
      playerState.body = null;
      abandonRest();
      playerState.rest = null;
      playerState.eyesMoved.set(0, 0, 0);
    };
  }, [spawn, entry]);

  /** Follows the rope, which takes no notice of walls. */
  function climb(dt: number): void {
    if (!body.current) return;
    locomotion.stop();
    // Dropped, so that a jump is not saved up for the landing.
    input.consumePress('jump');
    if (++climbSteps.current > MOST_CLIMB_STEPS) return;
    const motion = stepClimb(playerState.heading, input.isHeld('run'), dt);
    if (!motion) {
      playerState.speed = 0;
      return;
    }
    const [x, y, z] = motion.position;
    body.current.setNextKinematicTranslation({ x, y, z });
    playerState.heading = motion.heading;
    playerState.speed = motion.speed;
    playerState.verticalSpeed = 0;
    playerState.grounded = motion.walking || motion.done;
    const { run } = climbState;
    playerState.climb = run?.phase === 'climbing' ? { along: run.along, ...run.path.posture(run.along) } : null;
  }

  /** Sits or lies down, inside whatever is solid about the furniture. */
  function rest(dt: number): void {
    if (!body.current) return;
    locomotion.stop();
    // Where E uses something within reach of the seat, Space is how to get up.
    if (input.consumePress('jump') && restState.run?.rest.use && hasControlOfView()) standUp();
    const motion = stepRest(body.current.translation(), playerState.heading, dt);
    if (!motion) {
      playerState.speed = 0;
      return;
    }
    const [x, y, z] = motion.position;
    body.current.setNextKinematicTranslation({ x, y, z });
    playerState.heading = motion.heading;
    playerState.speed = motion.speed;
    playerState.verticalSpeed = 0;
    playerState.grounded = true;
    playerState.rest = isResting() ? motion.posture : null;
  }

  useBeforePhysicsStep(() => {
    if (!body.current || !collider.current || !controller.current) return;
    const dt = PHYSICS_TIMESTEP;
    if (isClimbing()) {
      climb(dt);
      return;
    }
    if (isResting()) {
      rest(dt);
      return;
    }
    const feet = body.current.translation();

    if (feet.y < respawnBelow) {
      const [x, y, z] = spawn.position;
      body.current.setTranslation({ x, y, z }, true);
      locomotion.stop();
      return;
    }

    const active = hasControl();
    const { steppingOut } = travelState;
    const direction = steppingOut
      ? moveDirection({ x: 0, z: 1 }, spawn.heading)
      : active
        ? moveDirection(input.moveAxes(), cameraState.yaw)
        : STANDING_STILL;
    const running = active && input.isHeld('run');
    const baseSpeed = steppingOut
      ? PLAYER.walkSpeed * STEP_OUT_PACE
      : running
        ? PLAYER.runSpeed
        : PLAYER.walkSpeed;
    locomotion.step(
      {
        direction,
        speed: baseSpeed * wadingFactor(feet.y, waterLevel),
        // Read first, so a press made behind a panel is dropped, not saved up.
        jumpPressed: input.consumePress('jump') && active,
        drifting: isUsing('drift'),
      },
      playerState.grounded,
      dt,
    );

    const { velocity } = locomotion;
    const requested = { x: velocity.x * dt, y: velocity.y * dt, z: velocity.z * dt };
    controller.current.computeColliderMovement(
      collider.current,
      requested,
      undefined,
      QueryGroup.playerMovement,
    );
    const moved = controller.current.computedMovement();
    locomotion.resolveVertical(requested.y, moved.y);

    const grounded = controller.current.computedGrounded();
    const standing = locomotion.isStanding({
      before: playerState.grounded,
      now: grounded,
      levelness: groundLevelness(controller.current),
    });
    const step = standing ? NO_MOVEMENT : moved;
    body.current.setNextKinematicTranslation({
      x: feet.x + step.x,
      y: feet.y + step.y,
      z: feet.z + step.z,
    });

    playerState.grounded = grounded;
    playerState.speed = Math.hypot(step.x, step.z) / dt;
    playerState.verticalSpeed = velocity.y;

    if (useCameraStore.getState().perspective === 'first') {
      playerState.heading = cameraState.yaw;
    } else if (direction.x !== 0 || direction.z !== 0) {
      playerState.heading = dampAngle(
        playerState.heading,
        headingOf(direction),
        PLAYER.turnRate,
        dt,
      );
    }
  });

  useFrame((_, delta) => {
    climbSteps.current = 0;
    if (!visual.current) return;
    visual.current.getWorldPosition(playerState.position);
    visual.current.rotation.y = playerState.heading;
    const eyes = eyesMoved(playerState.rest, playerState.heading);
    playerState.eyesMoved.lerp(eyes, 1 - Math.exp(-EYE_RATE * Math.min(delta, 0.05)));
  }, FrameOrder.character);

  const halfCylinder = PLAYER.height / 2 - PLAYER.radius;
  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      canSleep={false}
      position={entry as [number, number, number]}
    >
      <CapsuleCollider
        ref={collider}
        args={[halfCylinder, PLAYER.radius]}
        position={[0, PLAYER.height / 2, 0]}
        collisionGroups={ColliderGroup.player}
      />
      <group ref={visual}>
        <ExplorerModel />
      </group>
    </RigidBody>
  );
}
