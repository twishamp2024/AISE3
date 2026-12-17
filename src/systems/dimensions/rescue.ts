import { blame } from '@/systems/extensions/mods';
import { modOf } from '@/systems/extensions/ids';
import { useTravelStore } from '@/systems/portals/travelStore';
import { useMessageStore } from '@/systems/session/messageStore';
import { useSessionStore } from '@/systems/session/sessionStore';
import { HOME, places, type PlaceId } from './catalogue';
import { loadPlace } from './loadPlace';
import { usePlaceStore } from './placeStore';

/** Takes the explorer home from a mod's world that broke while it was being shown. */
export async function rescueFrom(place: PlaceId): Promise<void> {
  const { name } = places.get(place);
  blame(modOf(place), `Its world "${name}" broke.`);

  // Behind the vortex, the journey simply ends somewhere else. Otherwise it would try the same world again.
  const crossing = useTravelStore.getState().phase === 'crossing';
  if (crossing) useTravelStore.setState({ selected: HOME, loaded: null });
  else useTravelStore.getState().close();
  try {
    const home = await loadPlace(HOME);
    if (crossing) useTravelStore.getState().setLoaded(home);
    else usePlaceStore.getState().enter(HOME, home, { by: 'start' });
    useMessageStore.getState().show({ text: `${name} broke, so you are back in the Nexus.`, from: 'Mods' });
  } catch {
    useSessionStore.getState().setStopped('crash');
    useSessionStore.getState().setPhase('title');
  }
}
