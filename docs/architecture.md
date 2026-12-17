# Extension architecture

The game is becoming a platform: developers add content without editing the engine,
and players will install mods. This page says what exists, what is planned, and why.

Milestones 1 to 3 are built. **Players cannot install mods yet.**

## What exists

Everything is in `src/systems/extensions/`.

| File | What it does |
| --- | --- |
| `registry.ts` | A list of one kind of content. Refuses duplicate ids and keeps a fixed order |
| `scope.ts` | Everything one extension has set up, so that all of it can be undone |
| `events.ts` | Tells listeners what has happened in the game |
| `extension.ts` | The manifest, and the contexts that are all an extension may use |
| `extensionHost.ts` | Checks, starts and stops extensions |
| `official.ts` | Finds and starts `src/base/extension.ts` and every `src/world/*/extension.ts` |

Each registry sits with the system that reads it:

| Content | Registry | Registered in |
| --- | --- | --- |
| Places | `systems/dimensions/catalogue.ts` | `activate` |
| Panels with a key, such as the journal | `systems/session/panelStore.ts` | `activate` |
| Items for the bag | `systems/inventory/equipment.ts` | `content` |
| Emblems and Nexus displays | `systems/portals/displays.ts` | `content` |
| Voices (short sounds) and loops (steady ones) | `systems/audio/sounds.ts` | `content` |

Each world owns what is found in it: the lamp, its emblem and its keepsakes in the Nexus
are all in `src/world/forgotten-ruins/`. What every world shares is in `src/base/`.

### Lifecycle

1. The host checks the manifest: id, name and version.
2. It calls `activate` with a context that belongs to that extension.
3. The extension registers places and panels, and listens for events.
4. Its `content` downloads behind the title screen, then registers models, items and sounds.
5. When it stops, everything is undone, newest first.

If `activate` fails, whatever it had set up is undone, the reason is reported, and
the other extensions carry on. If only `content` fails, only that is undone. The world is
still there with a plain crystal for its emblem and no item, and explorers keep their place.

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
  content: () => import('./content'),
});
```

`extension.ts` loads before the title screen, so it must not import Three.js or scenery.
Those go in `content.ts`:

```ts
import { ConeGeometry } from 'three';
import { defineContent } from '@/systems/extensions/extension';
import { APPLE } from './apple';

export default defineContent(({ displays, items }) => {
  displays.register({
    id: 'orchard',
    emblem: () => [[new ConeGeometry(0.2, 0.5, 7), { at: [0, 0.25, 0] }]],
  });
  items.register(APPLE);
});
```

**Items** say what they do with `effects` (`light`, `drift`, `compass`) or a `stepSound`,
so the engine never needs to know an item by name. A new kind of effect is an engine change.

**Panels** bring their own key. A key that is already in use is refused, and the hints on
screen are written from what is registered.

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

## Mods as data

Everything is in `src/modding/`. **Nothing in the game uses it yet:** the loader comes next.
[modding-api.md](modding-api.md) is the reference for authors.

| File | What it does |
| --- | --- |
| `version.ts` | The version of the API, and which versions a range allows |
| `format.ts` | The pieces that formats are made of. Each checks a value and explains what is wrong |
| `manifest.ts`, `formats/` | What each file may contain, and every limit |
| `permissions.ts` | What a mod can ask for, and the gate that holds it to that |
| `modPackage.ts` | Reads a whole mod, then checks what is only wrong together |
| `modExtension.ts` | Makes a mod into an ordinary extension |
| `build/` | Builds worlds, models, items and sounds from the data |

1. `readMod` takes parsed JSON. Nothing is used until a format has read it, and a fresh
   copy is all that leaves. It must run after the game's own content has loaded.
2. Names become full ids, such as `quiet-orchard:pear`.
3. `modExtension` gives an extension for the usual host, so mods start, fail and stop as
   the game's own content does.
4. Its context goes through `limitContext`, which refuses anything without permission, or
   without the mod's id in front. `readMod` has already checked both. The gate is there in
   case it missed something.

To add a field, put it in the format with a limit, use it in `build/`, describe it in the
reference, and raise the middle number of `API_VERSION`.

## Limits today


- Descriptions, portal holograms and the photo viewfinder belong to the engine, and are not
  registered panels.
- Content registered after the world is on screen does not appear until something redraws
  it. Nothing does this yet, but the Mod Manager will.
- The host is **not** a security boundary. Extensions are trusted code that ships
  with the game. Never load anything from players through it.
- A mod's items and journal entries go in the main save for now. Giving each mod its own
  comes with the loader.
- The five gates in the Nexus do not lead to mods' worlds. Every other portal does.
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

**A bag keeps items the game does not know.** Their world may only have failed to download
this time, and the next autosave would otherwise lose them. They are hidden until they are
registered again.

## Milestones

| | Milestone | State |
| --- | --- | --- |
| 1 | Foundation: registries, ownership, lifecycle, events | Done |
| 2 | Move items, panels, sounds, emblems and Nexus displays over | Done |
| 3 | Extension API: data formats, permissions, versions | Done |
| 4 | Mod loader and sandbox: manifests, dependencies, load order, failures | Next |
| 5 | Example mods: a new dimension, and a content mod | Planned |
| 6 | Mod Manager | Planned |
| 7 | Hardening: hostile and crashing mods, limits, other browsers | Planned |
| 8 | Modding guides, templates and distribution | Planned |
