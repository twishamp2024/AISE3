# Extension architecture

The game is becoming a platform: developers add content without editing the engine,
and players will install mods. This page says what exists, what is planned, and why.

Only milestone 1 is built. **Players cannot install mods yet.**

## What exists

Everything is in `src/systems/extensions/`.

| File | What it does |
| --- | --- |
| `registry.ts` | A list of one kind of content. Refuses duplicate ids and keeps a fixed order |
| `scope.ts` | Everything one extension has set up, so that all of it can be undone |
| `events.ts` | Tells listeners what has happened in the game |
| `extension.ts` | The manifest, and the context that is all an extension may use |
| `extensionHost.ts` | Checks, starts and stops extensions |
| `official.ts` | Finds and starts every `src/world/*/extension.ts` |

Every place in the game is registered this way. `systems/dimensions/catalogue.ts`
holds the registry of places.

### Lifecycle

1. The host checks the manifest: id, name and version.
2. It calls `activate` with a context that belongs to that extension.
3. The extension registers content and listens for events through the context.
4. When it stops, everything is undone, newest first.

If `activate` fails, whatever it had set up is undone, the reason is reported, and
the other extensions carry on.

### Writing one

```ts
import { defineExtension } from '@/systems/extensions/extension';

export default defineExtension({
  manifest: { id: 'orchard', name: 'The Orchard', version: '1.0.0' },
  activate: ({ places, events, onShutdown }) => {
    places.register({
      id: 'orchard',
      kind: 'dimension',
      order: 10,
      name: 'The Orchard',
      description: 'Rows of quiet trees.',
      accent: '#ffaacc',
      load: () => import('./index'),
    });
    events.on('place:entered', ({ place }) => console.log(place));
    onShutdown(() => console.log('Goodbye.'));
  },
});
```

These files load before the title screen, so they must not import Three.js or scenery.

### Events

Each is sent after it has happened. A listener that fails is reported, and never
stops the others.

| Event | Carries |
| --- | --- |
| `place:entered`, `place:left` | `place` |
| `object:used` | `id`, `place` |
| `object:inspected` | `id`, `place`, `title` |
| `item:found` | `item`, `place` |
| `photo:taken` | `place` |

### Limits today

- Only places can be registered. Items, panels, sounds, portal emblems and the Nexus
  displays are still fixed lists.
- The host is **not** a security boundary. Extensions are trusted code that ships
  with the game. Never load anything from players through it.
- Stopping the extension that owns the current place does not move the explorer out.

## Decisions

**The five ring worlds are fixed.** The Nexus, the stones on every gate and several
carvings show five worlds. `RING_WORLDS` names them, apart from the open list of
dimensions. Community worlds will share a sixth gate.

**Mods will describe content as data, and the engine will build it.** That keeps
every mod low-poly and limits what one can break. The cost is that mods cannot use
their own shaders, React or Three.js.

**Mod scripts will run in a worker inside a sandboxed frame.** An ordinary worker is
not enough. Tested in Chrome 156:

| A script tries to | Ordinary worker | Worker in a sandboxed frame |
| --- | --- | --- |
| Open the game's saved data | Allowed | Blocked |
| Make a network request | Allowed | Blocked |
| Load code from an address | Allowed | Blocked |

An endless loop in the sandbox did not slow the page. Firefox and Safari are untested.
Browsers cannot limit a worker's memory, so a hostile mod could still exhaust the tab.

**Each mod's progress will be saved apart from the main save.** The main save will
never mention mods, so its format need not change and removing a mod cannot harm it.

## Milestones

| | Milestone | State |
| --- | --- | --- |
| 1 | Foundation: registries, ownership, lifecycle, events | Done |
| 2 | Move items, panels, sounds, emblems and Nexus displays over | Next |
| 3 | Extension API: data formats, permissions, versions | Planned |
| 4 | Mod loader and sandbox: manifests, dependencies, load order, failures | Planned |
| 5 | Example mods: a new dimension, and a content mod | Planned |
| 6 | Mod Manager | Planned |
| 7 | Hardening: hostile and crashing mods, limits, other browsers | Planned |
| 8 | Modding guides, templates and distribution | Planned |
