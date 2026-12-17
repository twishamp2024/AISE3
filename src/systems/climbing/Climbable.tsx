import { useFrame } from '@react-three/fiber';
import type { ReactNode } from 'react';
import { FrameOrder } from '@/config/frameOrder';
import { Interactable } from '@/systems/interaction/Interactable';
import { playerState } from '@/systems/player/playerState';
import { hasControl } from '@/systems/session/control';
import { beginClimb, catchRope } from './climber';
import type { Climb, ClimbDirection } from './climbPath';

interface ClimbableProps {
  id: string;
  climb: Climb;
  /** Which way this end leads. */
  leads: ClimbDirection;
  prompt?: string;
  /** Height to look at, above the ground the explorer stands on. */
  eyeLevel?: number;
  reach?: number;
  /** For an open shaft: anyone who falls in this close to the rope catches hold of it. */
  catches?: number;
  children?: ReactNode;
}

/** Below this, someone over an open shaft has fallen in. */
const FALLEN = 0.35;

/** One end of a climb. Put it in the place that end belongs to, outside any moved group. */
export function Climbable({
  id, climb, leads, prompt = leads === 'down' ? 'Climb down' : 'Climb up', eyeLevel = 1.1, reach = 2.7, catches, children,
}: ClimbableProps) {
  const { origin } = leads === 'down' ? climb.top : climb.bottom;
  const ground = leads === 'down' ? climb.path[0] : climb.path[climb.path.length - 1];

  useFrame(() => {
    if (catches === undefined || !hasControl()) return;
    const { position } = playerState;
    const aside = Math.hypot(position.x - origin[0], position.z - origin[2]);
    if (aside < catches && position.y < origin[1] + FALLEN) catchRope(climb, playerState);
  }, FrameOrder.character);

  return (
    <Interactable
      id={id}
      prompt={prompt}
      position={origin}
      focusOffset={[0, ground.at[1] + eyeLevel, 0]}
      reach={reach}
      bodyRadius={0.5}
      markerOffset={0.85}
      onInteract={() => beginClimb(climb, leads, playerState)}
    >
      {children}
    </Interactable>
  );
}
