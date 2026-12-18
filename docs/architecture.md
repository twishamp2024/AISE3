# Extension architecture

Developers add content without editing the engine, and players add mods without touching
the source code. Both go through the same registries. This page says how, and why.

| You want to | Read |
| --- | --- |
| Make a mod | [Making a mod](making-mods.md), then the [reference](modding-api.md) |
| Add official content, such as a world or an item | [What exists](#what-exists) |
| Add a rope, a ladder or a way between two worlds | [Climbing](#climbing) |
| Add something to sit or lie on | [Resting](#resting) |
| Give an object its own controls | [Objects with controls](#objects-with-controls) |
| Let mods do something new | [Extending the modding API](#extending-the-modding-api) |
| Change how mods are loaded or contained | [Loading mods](#loading-mods) |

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
| Things added to another's place | `systems/dimensions/additions.ts` | `content` |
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

**Places** have a `kind`, which decides who can reach them:

| Kind | Reached by | In the journal |
| --- | --- | --- |
| `hub` | Every portal. The Nexus | Only with something noted there |
| `dimension` | Every portal outside the Nexus | Once visited |
| `beneath` | A climb from another place. Undermere | Once visited |
| `test` | Its address, in development | Only with something noted there |

A place with no portals must have a `start`. It is where explorers go if they have no
saved spot, and where the Gate compass points.

### Which registry to use

| To add | Register it with | Copy |
| --- | --- | --- |
| A world | `places`, and `displays` for its emblem | `src/world/red-frontier/` |
| An item | `items`, then place a `Find` | `src/world/forgotten-ruins/lamp.tsx` |
| A panel with a key | `panels` | `src/base/` |
| A sound | `voices` or `loops` | `src/world/iron-district/sounds.ts` |
| Something in another's world | `additions` | `src/modding/builders/addition.tsx` |
| A reaction to what happens | `events.on` | The example above |
| Anything else that must be undone | `onShutdown` | The example above |

A new **kind** of content needs a `Registry` beside the system that reads it, and a line in
`createContext` in `extension.ts`. Nothing else in the host changes.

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

## Climbing

Everything is in `src/systems/climbing/`. It knows nothing about wells.

| File | What it does |
| --- | --- |
| `climbPath.ts` | What a climb is, and the maths of moving along one. No React, Three.js or physics |
| `climbState.ts` | The climb in progress, if any. `isClimbing()` asks |
| `climber.ts` | Starts a climb, moves it on by one physics step, and changes places |
| `climbView.ts` | Where the camera goes |
| `Climbable.tsx` | One end of a climb: the prompt, and catching anyone who falls in |

### Adding one

Describe the climb once, then put a `Climbable` at each end. The origin is on the rope, at
the height of the ground at the top:

```tsx
const LADDER: Climb = {
  id: 'orchard.ladder',
  sides: [0],
  path: [
    { at: [0, 0, 1], reach: 0 },
    { at: [0, 0, 0.4] },
    { at: [0, -5, 0.4] },
    { at: [0, -5, 1], reach: 0 },
  ],
  top: { place: 'orchard', origin: [4, 6, 2] },
  bottom: { place: 'orchard', origin: [4, 6, 2] },
};

<Climbable id="orchard.ladder-top" climb={LADDER} leads="down" />
<Climbable id="orchard.ladder-foot" climb={LADDER} leads="up" />
```

- `path` is where the feet go, from standing at the top to standing at the bottom. Both ends
  must be safe to stand on. Between them nothing checks for walls, so leave room.
- `sides` are the directions it can be entered from, as turns about the rope. The explorer
  walks around to the nearest one.
- `tuck` draws the legs up, and `reach` raises the arms.
- `tip` is how far down the third-person view looks. First person uses a gentler version, and
  stops suggesting once the player looks around.
- `camera` holds the third-person camera to a point. Use it only where the camera cannot find
  its own way, such as over a rim.

If `top` and `bottom` name different places, give the climb a `seam`.

### From one place to another

1. The far place starts to download as soon as the explorer sets off.
2. At the `seam` they hold still until it has arrived. If it does not, they climb back and are
   told why.
3. `enter` is called with `{ by: 'passage', pose }`. The pose is the safe spot at the far end,
   for anyone who later falls out of the world.
4. The new `Player` starts on the rope, at the same point of the climb. The camera keeps its
   angle and distance, so nothing seems to move.

Both places must look the same from the seam. The well does it like this, in `src/world/well/`:

- `passage.ts` holds every measurement. Each world builds the same `WellEnd` from it.
- The shaft is not lit by its world, so its colours are the same in both.
- Each world's `gloom` function reaches 1 in the middle of the shaft. At 1, `SunLight` lights
  the explorer the same everywhere.
- A disc of light stands in for whichever end belongs to the other world.

`tests/climbing.test.ts` climbs it both ways, and `tests/undermere.test.ts` checks that the
explorer and the camera fit.

### What changes during a climb

- `hasControl()` is false, so nobody can walk, jump, use things or raise the camera. `canLook()`
  stays true, so looking, zooming and changing perspective still work.
- The autosave waits. The last save is from solid ground.
- Pausing holds the explorer still.

## Resting

Everything is in `src/systems/resting/`, and works as climbing does.

| File | What it does |
| --- | --- |
| `restState.ts` | What a rest is, and the one in progress, if any. `isResting()` asks |
| `rester.ts` | Starts a rest, moves it on by one physics step, and says how the body is held |
| `restView.ts` | Turns the view to suit, until the player looks around |

To add one, describe a `Rest` and call `beginRest`. `src/world/frozen-outpost/bunkRest.ts`
has two:

- `beside` is clear floor to start from and get up to. The explorer walks there first, so
  nothing may stand in between. Keep the `reach` of the object short.
- `spots` are taken in order and left in reverse. Lying down goes by way of sitting. Nothing
  checks for walls on the way.
- `views` is where each perspective looks at first. Yaw is measured from the way the explorer
  faces.

While resting, `hasControl()` is false and `canLook()` stays true, as on a rope. The autosave
goes on, and records standing at `beside`. Leaving the place ends the rest at once.

### Seats with a use

A `Rest` may also have:

- `use`, asked once seated. While it gives something, E uses it (such as the factory
  console) and Space stands up.
- `held`, which keeps the explorer seated while it is true, such as while the seat travels.
- `resumeRest(rest)` puts the explorer back in a seat at once, with no walking, as after a
  change of place.

`restState.lift` raises a seated explorer a little, for weightlessness.

## The travelling factory

The control-room console moves the whole factory, with the explorer in it, to another
place. It is in `src/world/iron-district/transport/`:

| File | What it does |
| --- | --- |
| `destinations.ts` | Every four-bit code and where it goes, in one table. `checkCode` refuses unassigned codes |
| `drive.ts` | The journey as a timeline with no React or physics: phases, weight, shutters, light |
| `factoryStore.ts` | The journey in progress and the code on the console |
| `driver.ts` | Starts a journey, steps it every frame, and changes place behind the brightest light |
| `ConsolePanel.tsx` | The code panel. `ConsoleScreen.tsx` is the screen above the console |
| `Shutters.tsx`, `LooseCargo.tsx`, `FactoryDrive.tsx` | Doors and windows, floating things, and the drive's light and sound |

`src/systems/vehicles/vehicleStore.ts` says whether the explorer is riding something. While
they are, nothing is saved and arrival captions wait.

Each Wonder is a place of kind `site`, registered by `src/world/wonders/extension.ts` and
loaded only when the factory sets off for it. `site.tsx` builds the ground round the same
factory, levels the yard it stands in, and gives every site the same arrival. The history
of each is in `lore/`. `journalText` labels every line as history, architecture,
significance, or legend that is not documented fact.

## Objects with controls

`openControls(Component)` in `interactionStore` shows a panel that belongs to one object, such
as the radio. It frees the mouse, and E or Esc closes it, as with a description. Give it
`role="dialog"`, and move the focus to its first button.

## Mods as data

Everything is in `src/modding/`. It downloads only if a mod is installed.
[modding-api.md](modding-api.md) is the reference for authors.

| File | What it does |
| --- | --- |
| `version.ts` | The version of the API, and which versions a range allows |
| `format.ts` | The pieces that formats are made of. Each checks a value and explains what is wrong |
| `manifest.ts`, `formats/` | What each file may contain, and every limit |
| `permissions.ts` | What a mod can ask for, and the gate that holds it to that |
| `modPackage.ts` | Reads a whole mod, then checks what is only wrong together |
| `modExtension.ts` | Makes a mod into an ordinary extension |
| `builders/` | Builds worlds, models, items and sounds from the data |

1. `readMod` takes parsed JSON. Nothing is used until a format has read it, and a fresh
   copy is all that leaves. It must run after the game's own content has loaded.
2. Names become full ids, such as `quiet-orchard:pear`.
3. `modExtension` gives an extension for the usual host, so mods start, fail and stop as
   the game's own content does.
4. Its context goes through `limitContext`, which refuses anything without permission, or
   without the mod's id in front. `readMod` has already checked both. The gate is there in
   case it missed something.

`mods/` holds two example mods and `templates/` two starting points. Nothing in `src/` knows
about them, and the game does not contain them. `tests/exampleMods.test.ts` installs them as a player would.

### Things added to existing places

An addition belongs to one extension and stands in a place that belongs to another.
`PlaceHost` draws every addition beside the place's own `World`, so a world never knows what
has been added to it. A place must give its ground `height` to be added to. The test island
does not.

The world was not built around these things, so one near a portal, or where the explorer
appears, has no colliders during that visit. Nobody can be shut in.

### Extending the modding API

1. Put the field in its format in `formats/`, with a limit.
2. Use it in `builders/`. If it reaches a registry mods could not use before, give it a
   permission in `permissions.ts`.
3. Test what it allows and what it refuses.
4. Describe it in the [reference](modding-api.md), and raise the middle number of `API_VERSION`.

Below 1.0.0, step 4 means every mod must change its `api`. From 1.0.0 on, mods written for an
older version keep working.

## Loading mods

`systems/extensions/mods.ts` looks for installed mods when the game starts. If there are
any, it waits for the game's own content, then hands over to `src/modding/library/`.

| File | What it does |
| --- | --- |
| `library.ts` | Installs, removes and switches mods on or off |
| `zip.ts`, `packed.ts` | Find the mod in a zip or a folder, and read only the files it lists |
| `package.ts` | Opens the text files of a mod |
| `survey.ts` | Works out which mods can start and why the others cannot, without starting any |
| `order.ts` | Decides which mods can start, and in what order |
| `loader.ts` | Starts them one by one |
| `modStore.ts` | What became of each mod when the game started |
| `manager.ts` | Everything the Mod Manager shows, as plain functions |

1. Stored mods are read and checked again. What is stored is never trusted.
2. `planOrder` puts each mod after its dependencies. The order never depends on when
   something was installed. Of two mods that conflict, the one that says so does not start.
3. Each mod starts, then its content loads. If either fails, all of it is undone.
4. A mod that fails is reported, and takes with it only the mods that need it.
5. Optional mods change nothing about the order. Additions to their worlds are left out unless
   a suitable version is there.

**Changes take effect the next time the game starts.** Nothing is pulled out from under an
explorer, and worlds never change shape while somebody is in them.

### The Mod Manager

`src/ui/mods/` opens from the title and pause screens, and downloads when it is opened.

1. A chosen zip or folder is read in the browser. Nothing is sent anywhere.
2. `examine` checks it, and says what it asks for and what it would replace.
3. The player agrees to all of it or none of it. Only then is anything stored.

The list compares what is stored with what the game started with, so it can say what a
restart will change. The loader and the list use the same `survey`, so they cannot disagree.

### When a mod breaks

| What breaks | What happens | Where |
| --- | --- | --- |
| Its files | It does not start, and the rest do | `survey.ts`, `loader.ts` |
| Something it adds to a world | That is left out | `Contained` in `PlaceHost` |
| A world of its own | The explorer goes to the Nexus, even in mid-journey | `rescue.ts` |
| Its script | The script ends, and the rest of the mod stays | `runScript.ts` |
| Anything else that is drawn | The title screen comes back | `WorldBoundary` |
| The whole page freezes | The next start leaves all mods out, once | `safeStart.ts` |

`safeStart.ts` leaves a note in `localStorage` before a place is built, and removes it ten
seconds after. A frozen page cannot remove it. Closing or hiding the page removes it too, so
neither looks like a crash.

The physics engine throws on some long, thin shapes, and no simple rule says which. `Solid`
tries each shape from a mod before using it.

### Scripts

`src/modding/sandbox/` runs a mod's script in a worker inside a sandboxed frame.

| File | What it does |
| --- | --- |
| `sandbox.ts` | Makes the frame and the worker, and passes text in and out |
| `runScript.ts` | Checks every message, and stops scripts that flood the game or hang |
| `scriptServices.ts` | The few things the game does for a script |

A script can change everything inside its own worker, so nothing there is a defence. The
defences are the browser's walls around the frame, and the checks in `runScript.ts`.
**Never add `allow-same-origin` to the frame,** and never act on a message unchecked.

To let scripts do more, add a kind of message in `runScript.ts` with a check and a limit, a
method in the prelude of `sandbox.ts`, and a line in the reference.

### Saves

| Key | Holds |
| --- | --- |
| `autosave` | The main save. It never mentions a mod |
| `mod-save:<id>` | What was found in one mod, including anything it added to the game's worlds |
| `mod-data:<id>` | What its script has saved |
| `mod-whereabouts` | Where the explorer stands, while that is in a mod's world |
| `mod:<id>` | The installed mod itself |

In a mod's world, the main save keeps the last spot in one of the game's own places. Without
the mod, explorers go back there. Its part is kept in case the mod returns. A mod that does
not start has its save neither read nor written.

## Giving mods to people

| Kind | Where it lives | Checked by |
| --- | --- | --- |
| Official content | `src/`, as trusted code | Review and tests |
| A mod being written | A folder on its author's computer, added with **Add a folder** | The game |
| A player's mods | The browser's storage | The game, when added and at every start |
| Mods on the website | `mods/` and `templates/`, as zips | Tests, then the game |

`tools/modDownloads.ts` makes the zips and the [page that lists them](https://twishamp2024.github.io/AISE3/mods/)
during the build. The game links to the page and knows nothing about what is on it.

**A library of mods in the game** is possible without changing the core. It would list names,
addresses and a SHA-256 of each zip. A chosen zip would be fetched, compared with its hash, and
then go through `openZip`, `gather` and `examine`, the same door as a file. The hash shows that a zip is the one
that was listed, not that it is safe, so the player would still be asked. It was left out
because someone would have to look after the list.

## Limits today

- Descriptions, portal holograms and the photo viewfinder belong to the engine, and are not
  registered panels.
- The limit on what is added to a world is for each mod. Many mods adding to one world could
  still make it slow.
- An error in a `useFrame` is not contained, because React does not see it. Mods have no way
  to cause one that we know of.
- Mods cannot change how the explorer looks or moves, add panels, or add new effects to items.
  Each would need its own format.
- Mods cannot add climbs, rests or objects with controls.
- Mods are not signed, and nothing looks for updates. Players add a new version by hand.
- The host is **not** a security boundary. Extensions are trusted code that ships
  with the game. Mods go through it only as data, and their scripts go to the sandbox.
- The journal lists what was found in mods after everything else, once the game restarts.
- The five gates in the Nexus do not lead to mods' worlds. Every other portal does.
- Stopping the extension that owns the current place does not move the explorer out.

## Decisions

**The five ring worlds are fixed.** The Nexus, the stones on every gate and several
carvings show five worlds. `RING_WORLDS` names them, apart from the open list of
dimensions. Community worlds will share a sixth gate.

**Mods describe content as data, and the engine builds it.** That keeps
every mod low-poly and limits what one can break. The cost is that mods cannot use
their own shaders, React or Three.js.

**Mod scripts run in a worker inside a sandboxed frame.** An ordinary worker is
not enough. Tested in Chrome 156 and in WebKit, Safari's engine:

| A script tries to | Ordinary worker | Worker in a sandboxed frame |
| --- | --- | --- |
| Open the game's saved data | Allowed | Blocked |
| Make a network request | Allowed | Blocked |
| Load code from an address | Allowed | Blocked |

An endless loop in the sandbox did not stop the page. Firefox is untested.
Browsers cannot limit a worker's memory, so a hostile mod could still exhaust the tab.

**Each mod's progress is saved apart from the main save.** The main save
never mentions mods, so its format need not change and removing a mod cannot harm it.

**A bag keeps items the game does not know.** Their world may only have failed to download
this time, and the next autosave would otherwise lose them. They are hidden until they are
registered again.

**A mod names only the API version, not the game's.** Two numbers that mean nearly the same
would sooner or later disagree. Anything a mod can rely on is part of the API.

**Mods cannot contain pictures, models or recordings.** The only ones in the game are the songs
on the cabin's radio, and a mod made only of shapes cannot break the art style or hide anything in a file.

## Milestones

| | Milestone | State |
| --- | --- | --- |
| 1 | Foundation: registries, ownership, lifecycle, events | Done |
| 2 | Move items, panels, sounds, emblems and Nexus displays over | Done |
| 3 | Extension API: data formats, permissions, versions | Done |
| 4 | Mod loader and sandbox: manifests, dependencies, load order, failures | Done |
| 5 | Example mods: a new dimension, and a content mod | Done |
| 6 | Mod Manager | Done |
| 7 | Hardening: hostile and crashing mods, limits, other browsers | Done, except Firefox |
| 8 | Modding guides, templates and distribution | Done |
