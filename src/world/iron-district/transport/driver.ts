import { playCue } from '@/systems/audio/soundEngine';
import { cameraState } from '@/systems/camera/cameraState';
import type { PlaceId } from '@/systems/dimensions/catalogue';
import { loadPlace } from '@/systems/dimensions/loadPlace';
import { usePlaceStore } from '@/systems/dimensions/placeStore';
import { useInteractionStore } from '@/systems/interaction/interactionStore';
import { isSeated, resumeRest } from '@/systems/resting/rester';
import { restState, type Rest } from '@/systems/resting/restState';
import { useVehicleStore, vehicleState } from '@/systems/vehicles/vehicleStore';
import { ConsolePanel } from './ConsolePanel';
import type { Destination } from './destinations';
import {
  CHANGE_AT, holdsSeat, liftAt, LONGEST_WAIT, nextPhase, progressAt, veilAt, type DrivePhase,
} from './drive';
import { drive, useFactoryStore } from './factoryStore';
import { STOOL_BESIDE, STOOL_SEAT } from './stoolRest';

export const FACTORY_ID = 'iron-district.factory';

/** Asks to open the console once seated, after choosing it from where one stands. */
let consoleWanted = false;

export function openConsole(): void {
  useInteractionStore.getState().openControls(ConsolePanel);
}

/** The stool, with the console in reach and a seat that holds on during a journey. */
export const STOOL: Rest = {
  ...STOOL_SEAT,
  use: () => {
    const { phase } = useFactoryStore.getState();
    return holdsSeat(phase) ? null : { id: 'iron-district.console', prompt: 'Use the console', onUse: openConsole };
  },
  held: () => holdsSeat(useFactoryStore.getState().phase),
};

/** Sits down, and opens the console as soon as the explorer is settled. */
export function sitToUseConsole(sit: (rest: Rest) => void): void {
  consoleWanted = true;
  sit(STOOL);
}

function setPhase(phase: DrivePhase): void {
  drive.elapsed = 0;
  useFactoryStore.setState(phase === 'idle' ? { phase, to: null, from: null } : { phase });
}

/** Starts a journey. The console has already checked the code. */
export function beginDrive(destination: Destination): void {
  const { phase } = useFactoryStore.getState();
  const here = usePlaceStore.getState().current;
  if (phase !== 'idle' || !here) return;

  Object.assign(drive, { elapsed: 0, changed: false, crossing: false, destination: null, lost: false });
  useFactoryStore.setState({ phase: 'sealing', to: destination, from: here, notice: null });
  useVehicleStore.getState().board({
    vehicle: FACTORY_ID, from: here, to: destination.place, label: `Travelling to ${destination.name}`,
  });
  playCue('door');

  // Downloads while the doors close, so a quick connection never waits.
  loadPlace(destination.place).then(
    (definition) => {
      if (useFactoryStore.getState().to === destination) drive.destination = definition;
    },
    () => {
      if (useFactoryStore.getState().to === destination) drive.lost = true;
    },
  );
}

/** Changes the place around the factory. Everything in it stands where it was. */
function changePlace(destination: Destination): void {
  const { destination: definition } = drive;
  if (!definition) return;
  drive.view = { yaw: cameraState.yaw, pitch: cameraState.pitch };
  drive.crossing = true;
  drive.changed = true;
  drive.elapsed = CHANGE_AT;
  playCue('hush');
  // Should anything go wrong from here, the explorer stands beside the stool.
  usePlaceStore.getState().enter(destination.place, definition, {
    by: 'passage', pose: { position: STOOL_BESIDE, heading: Math.PI },
  });
}

/**
 * Moves a journey on. Called every frame by each factory, with the place it was
 * built in. Only the one in the current place counts: the other is being taken down.
 */
export function stepDrive(builtIn: PlaceId, dt: number, time: number): void {
  if (builtIn !== usePlaceStore.getState().current) return;
  const state = useFactoryStore.getState();
  if (consoleWanted && !restState.run) consoleWanted = false;
  if (consoleWanted && isSeated()) {
    consoleWanted = false;
    openConsole();
  }
  if (state.phase === 'idle') return;
  // The first frame in the new place: the explorer looks where they looked before.
  if (drive.crossing) {
    drive.crossing = false;
    resumeRest(STOOL);
    cameraState.yaw = drive.view.yaw;
    cameraState.pitch = drive.view.pitch;
  }

  drive.elapsed += dt;
  const { phase, to } = state;
  if (phase === 'travelling' && !drive.changed && drive.elapsed >= CHANGE_AT && to) {
    if (drive.destination) {
      changePlace(to);
      return;
    }
    if (drive.lost || drive.elapsed > CHANGE_AT + LONGEST_WAIT) {
      drive.lost = true;
      drive.changed = true;
      drive.elapsed = CHANGE_AT;
      useFactoryStore.getState().setNotice(`The factory could not find its way to ${to.name}, and came down where it started.`);
    }
  }

  const next = nextPhase({ phase, elapsed: drive.elapsed, changed: drive.changed });
  if (next) {
    setPhase(next);
    if (next === 'landing') playCue('clunk');
    if (next === 'opening') {
      // Weight is back and everything has settled, so the explorer may get up.
      useVehicleStore.getState().alight();
      playCue('door');
    }
  }
  const now = useFactoryStore.getState().phase;
  restState.lift = liftAt(now, drive.elapsed, time);
  vehicleState.veil = veilAt(now, drive.elapsed, drive.changed);
  vehicleState.progress = progressAt(now, drive.elapsed);
}

/**
 * Called by each factory as it is built. After a change of place the journey
 * carries on, with the explorer still in the seat. Otherwise one was cut short,
 * such as by a return to the title screen, and the factory stands with its doors open.
 */
export function factoryBuilt(): void {
  if (useFactoryStore.getState().phase === 'idle') return;
  if (drive.crossing) resumeRest(STOOL);
  else endDrive();
}

/** Stops at once, with the doors open. */
export function endDrive(): void {
  setPhase('idle');
  Object.assign(drive, { elapsed: 0, changed: false, crossing: false, destination: null, lost: false });
  restState.lift = 0;
  vehicleState.veil = 0;
  vehicleState.progress = 0;
  consoleWanted = false;
  useVehicleStore.getState().alight();
}

// A journey belongs to one change of place. Any other, such as a rescue, ends it.
usePlaceStore.subscribe(({ current }, before) => {
  if (current === before.current || useFactoryStore.getState().phase === 'idle') return;
  if (!drive.crossing) endDrive();
});
