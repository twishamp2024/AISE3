# The Infinite Elsewhere

A peaceful, low-poly 3D exploration game for the browser: five small dimensions
joined by portals. There are no enemies, timers or missions.

## Play it in your browser

**[Play The Infinite Elsewhere](https://twishamp2024.github.io/AISE3/)**

Open the link and select **Start exploring**. It is free, with nothing to install
and no account. See [Controls](#controls) for the keys.

**Have a question?** The [player guide](docs/player-guide.md) answers the common ones, such
as how to use your bag, take photos and get home.

**Want more worlds?** Download a [mod](https://twishamp2024.github.io/AISE3/mods/), or
[make your own](docs/making-mods.md).

You need a desktop or laptop with a keyboard and mouse. Chrome is the only browser
tested so far. Phones and tablets are not supported. The game saves your place in
the browser you play in, and nowhere else.

If the game is blank or very slow, turn on hardware acceleration in your browser's
settings, then restart the browser.

**On a Windows laptop with two graphics chips**, the browser may run on the weaker
built-in one, and busy places such as inside the Great Pyramid can then lag. Open
**Settings → System → Display → Graphics**, choose your browser, set it to
**High performance** and restart the browser. To check, open `chrome://gpu` in
Chrome: the renderer should name your dedicated graphics card, such as NVIDIA.

### Run it on your own computer

You only need this to play without the website or to change the game. It takes a few
minutes to set up the first time.

1. **Install Node.js**, the free program that runs the game. Get the version marked
   LTS from [nodejs.org](https://nodejs.org). It must be 22.12 or newer.
2. **Download the game.** Get the
   [ZIP file](https://github.com/twishamp2024/AISE3/archive/refs/heads/main.zip)
   and unzip it. You will have a folder called `AISE3-main`.
3. **Open a terminal in that folder.** On Windows, open the folder, type `cmd` in the
   address bar and press Enter. On a Mac, open Terminal, type `cd` and a space, drag
   the folder onto the window and press Return.
4. **Install the game's parts.** You only do this once, and it needs the internet.
   Lines marked `warn` are harmless:

   ```bash
   npm install
   ```

5. **Start the game:**

   ```bash
   npm run dev
   ```

6. **Open the address it prints** in your browser, usually
   [http://localhost:5173](http://localhost:5173). Keep the terminal open while you
   play.

To stop, press Ctrl + C in the terminal. To play again, repeat steps 3, 5 and 6. Your
place here is saved separately from the website.

| If this happens | Try this |
| --- | --- |
| `npm` is not found | Install Node.js, then close the terminal and open a new one |
| `package.json` is not found | The terminal is in the wrong folder. Repeat step 3 with the folder that contains `package.json` |
| The page does not load | Check the terminal is still open, and use the exact address it printed |

## Status

**Milestone 3, filling in the dimensions, is complete.** The Nexus, portals, the
destination hologram, the vortex, and saving all work, and all five dimensions have
their planned areas:

| Dimension | What is there |
| --- | --- |
| Forgotten Ruins | Temple, corridor, courtyard, underground chamber, eastern remains, jungle |
| Red Frontier | Settlement, a well that can be climbed down, watchtower, desert, rock formations, paths |
| Frozen Outpost | Research cabin inside and out, with a radio and a bunk to use, frozen lake, mountain trail and viewpoint, snowy forest |
| Iron District | Factory inside and out, machinery, control room, railway and signal, storage tanks |
| Unknown Planet | Landing pod, stone circle, ribbed passage and chamber, hanging stair, strange plants, rock formations |

**There is a world under the well.** Climb down the rope in Red Frontier's square to reach
Undermere, a lamplit cavern around a lake: stepping stones to an island of singing bowls,
a village with its lamps lit, a lifting wheel, the roots of a desert tree, painted stones
and a crystal garden. It has six things to inspect and three lanterns. No portal leads
there. The same rope leads back up.

Forgotten Ruins has five things to inspect and three braziers to light. Red
Frontier has four things to inspect, three lanterns and a working wind pump. Frozen
Outpost has five things to inspect, a door, a stove and a lantern. Iron District has
four things to inspect, a railway signal, and a main switch that starts the whole
factory. Unknown Planet has six things to inspect, seven stones that wake at a touch,
a chart of the worlds and flowers that shut when you hurry. Lights, doors, stones and
machines reset when you leave: only your position, visited places, journal, photos and
bag are saved.

**The factory travels to the Seven Wonders.** Sit on the stool in Iron District's
control room and press E to use the console. Choose a four-bit code with the arrow keys
and press Enter. The first bit (the MCB) chooses the list: 0 for the Seven Wonders of the
Ancient World, 1 for the New Seven Wonders. The doors and shutters close, loose things
float, and the whole factory moves, with you in it. Code 1111 brings it home.

| Code | Wonder | Code | Wonder |
| --- | --- | --- | --- |
| 0000 | Great Pyramid of Giza | 1000 | Great Wall of China |
| 0001 | Hanging Gardens of Babylon | 1001 | Petra |
| 0010 | Statue of Zeus at Olympia | 1010 | Christ the Redeemer |
| 0011 | Temple of Artemis at Ephesus | 1011 | Machu Picchu |
| 0100 | Mausoleum at Halicarnassus | 1100 | Chichén Itzá |
| 0101 | Colossus of Rhodes | 1101 | Colosseum |
| 0110 | Lighthouse of Alexandria | 1110 | Taj Mahal |
| 0111 | (no Wonder) | 1111 | Back to Iron District |

Each Wonder has a stone with a glowing crystal near the factory. Study it to read its
history, and choose whether to record it in your journal. Legends are labelled as legends.
The lost ancient Wonders are reconstructions, and say so.

**The discovery journal works.** Anything you inspect is noted down the first time you
look at it. Press J to read it back, one page for each world you have visited. It
never says how much is left to find.

**Photography works.** Press F to raise a camera, zoom with the wheel, and press E or
click to take a photo. Press V to step into the picture yourself. Photos are kept in
the journal, on the page of the world you took them in, where you can enlarge, download
or remove them.

**Every place has its own sound.** Wind, birds, dripping water, slow music, footsteps
that match the ground, and sounds for the things you use. It starts when you select
Start exploring. Press M to turn it off, or set the volume on the pause screen.

**The bag works.** One useful thing has been left behind in each world. Pick it up and you
start using it; press B to put it away or take it out again. Nothing in the bag is needed
to go anywhere, and there are no limits, weights or wear.

| In the bag | Left in | What it does |
| --- | --- | --- |
| Traveller's lamp | Forgotten Ruins | Lights the way around you |
| Trail bells | Red Frontier | Ring softly as you walk |
| Long scarf | Frozen Outpost | Keeps you warm, and does nothing else |
| Gate compass | Iron District | Points to the nearest portal |
| Drifting seed | Unknown Planet | Lets you float gently down |

## Development commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Type-check, lint and unit tests |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |

### Publishing

Every push to `main` updates the website, through `.github/workflows/publish.yml`
and GitHub Pages. It type-checks, lints, tests and builds first. If any of those
fail, the website keeps its last working version.

## Controls

| Input | Action |
| --- | --- |
| W A S D | Walk, relative to the camera |
| Mouse | Look around |
| Shift | Run, or climb faster |
| Space | Jump |
| E | Interact, or close a panel |
| F | Raise or lower your camera. While it is up, E or a click takes a photo |
| J | Open or close your journal |
| B | Open or close your bag |
| V | Switch first and third person |
| Wheel | Zoom in third person, or through the camera |
| C | Bring the third-person camera behind you |
| M | Turn the sound off or on |
| Esc | Pause, or close a panel |

At a rope, press E to climb. You can look around on the way, and pause.

On the bunk in Frozen Outpost, press E, choose Sit or Lie down, and press E again to get
up. The radio on the desk works with the mouse, or with Tab, Enter and the arrow keys. It
keeps playing after you step away from it, and stops when you leave the world.

At a portal, press E, choose a world, then select Travel here. The hologram also
works with Tab, Space and Enter.

If a browser refuses pointer lock, hold a mouse button to look around instead.

## Project structure

```text
src/
  app/          Canvas, physics world, screen switching
  config/       Tuning: player, camera, collision groups, frame order
  art/          Palette, shared materials, code-built geometry helpers
  lib/          Small pure maths helpers
  systems/
    input/        DOM events to game actions
    session/      Title, exploring and paused states; pointer lock
    player/       The player entity, movement, character model and animation
    camera/       One rig for both perspectives
    interaction/  Finding, highlighting and using objects
    climbing/     Ropes and ladders, within a place or from one place to another
    resting/      Sitting and lying down, and getting up again
    vehicles/     Whether the explorer is riding something, such as the factory
    dimensions/   Registry of places, loading them, and where you arrive
    extensions/   How content is registered, started, stopped and told about events
    portals/      The gate, hologram, vortex and the journey between places
    photography/  The explorer's camera, taking photos and storing them
    journal/      What the explorer has inspected, and how it is grouped into pages
    inventory/    The things you can carry: their models, what each does, and the bag
    audio/        Sound made in code: the mixer, each kind of sound, footsteps, settings.
                  Also the radio, which plays recordings through the same mixer
    save/         Autosave to IndexedDB
  base/         What every world shares: the journal and bag panels, and common sounds
  modding/      Reads mods, which are JSON, and builds worlds, items and sounds from them
  ui/           Title, HUD, viewfinder, travel, inspection, journal and bag panels, pause
                screen
  world/
    shared/       Reusable pieces: terrain, sky, plants, clouds, instancing, blocks
    nexus/        The hub, with five portals
    <dimension>/  One folder per dimension
    undermere/    The world beneath Red Frontier, reached by the well
    well/         The well's shaft and rope, which both of its worlds build
    wonders/      The fourteen Wonders the factory travels to, with their histories
    glade/        The milestone 1 island, kept for testing
mods/           Two example mods, which the game does not include
songs/          The recordings that the cabin's radio plays
templates/      Two small mods to start your own from
tools/          Puts the mods on the website as zips when the game is built
docs/           Guides for players, mod makers and developers
tests/          Unit tests for the pure logic
```

## How it works

**State lives in two places.** Zustand stores hold things the interface shows,
such as the perspective or the current prompt. Anything that changes every frame
(`playerState`, `cameraState`) is a plain object that systems read in the frame
loop, so moving around never re-renders React.

**Each frame runs in a fixed order**, set in `src/config/frameOrder.ts`: look,
physics, character, camera, photography, interaction, draw. Physics steps at 60 Hz and is
interpolated, so motion stays smooth at any refresh rate.

**Both perspectives are one camera.** They share an anchor point at eye height
and one view direction. They differ only in how far back the camera sits, so V
moves it along a straight line for 250 ms and nothing about the player changes.

**Camera collision** sweeps a small ball from the explorer towards the camera. It
pulls in at once for anything solid, glides in behind leaves, and eases back out.
High canopies affect only the camera. The edges of each place and the bridge rails
block only the explorer.

**A journey is a small state machine** in `src/systems/portals/journey.ts`:
choosing, departing, crossing, arriving. It is pure and unit-tested.
`TravelDirector` runs it and swaps places while the vortex covers the view. The
destination downloads during the departure. If that fails, you return to the
hologram with a message and can try again.

**One place exists at a time.** Leaving unmounts it, which frees its geometry and
colliders. Each place is its own download of a few kilobytes.

**The game saves itself** every three seconds, and when you pause or hide the
page. It stores where you stand and which places you have visited. Going
through a portal starts you at the portal, and climbing a rope leaves you beside it. The
exact spot is restored when you reload the page. Nothing is saved on a rope, so a reload
there puts you back where you last stood.

**The journal keeps the words, not just the ids.** `inspect()` opens a description and
records it in one step. Entries carry their own title and text, so the journal can show
every world without loading any of them. Looking again updates an entry if its text has
changed. Something that changes, like the floating core on Unknown Planet, gets one
entry per title. Saves from before the journal still load, with an empty one.

**A photo is exactly what the viewfinder showed.** `framing.ts` decides the frame for
both. `develop.ts` draws the scene once more and copies that part of the canvas, so
prompts and panels never appear in a picture. Each photo is stored by itself in the
same database as the save, so the autosave does not rewrite pictures every few seconds.
If the browser refuses to store one, the game says so and keeps it until the page closes.

**Each thing in the bag has one model with three uses.** `Find` leaves it in the world,
`ExplorerGear` hangs it on the explorer, and `Portraits` draws its picture for the bag,
all from the same shapes. It lives in the folder of the world it is found in, such as
`world/forgotten-ruins/lamp.tsx`, and says there what it does: an `effects` list (`light`,
`drift` or `compass`) or a `stepSound`. To add something, copy one of these, register it
in the world's `content.ts`, and place a `Find`.

**When you rebuild a place,** raise `revision` in its `extension.ts`. Anyone saved
there restarts at its portal, so they never wake up inside a new wall. Everything
else they have is kept. If a place is missing altogether, they restart in the Nexus.

**Every sound is made in code too,** apart from the songs on the radio. `waveforms.ts` and
`loops.ts` work out raw sound as numbers, `voices.ts` shapes short sounds, and
`soundEngine.ts` mixes them through a limiter so nothing can startle. Each place
describes its wind, chords, calls and ground in its own `soundscape.ts`, and any sound
only it uses in `sounds.ts`. Indoors, the
`shelter` function muffles the world outside. To make an object hum or crackle, put a
`SoundSource` inside it. To give an `Interactable` a sound when used, set its `sound`.

**The radio plays every recording in `songs/`,** in the order of their names, and makes each
title from the file name. To change what it plays, add, remove or rename files there. One
media element streams one song at a time through the same mixer as everything else, so two
can never overlap, the game's volume and mute apply, and nothing downloads before Play.

**Everything visible is made in code.** Colour is stored in the vertices, so most
of the world shares one material and repeated objects are instanced.

**The underground chamber needs no hole in the ground.** Terrain is a height for
every point, so it cannot have caves. Here, the ground under the courtyard dips
into a pit, and the paving is the chamber's ceiling. The sizes in
`world/forgotten-ruins/courtyardLayout.ts` keep the sides of the pit out of sight,
and `tests/ruins.test.ts` checks them.

**The well does need one.** A `TerrainSpec` can list `openings`, which are cut through both
what is seen and what is walked on. Undermere's roof is a second terrain with `overhead`
set, which makes it face down. Something has to hide the edge of every opening: the
stones of the well, and the ring of rock around the mouth of the shaft.

**The well joins two worlds without a cut.** Only one place exists at a time, so both
build the same shaft from `world/well/passage.ts`, and swap halfway down, where each looks
exactly like the other. [Climbing](docs/architecture.md#climbing) explains how.

**Soft light dims indoors, and snow stays out.** A place can give its atmosphere
and its drifting motes a `shelter` function that says how enclosed a point is.

**Mountain trails are part of the terrain.** `levelTrail` cuts a climbing path into
a hillside from a list of corners and heights. `tests/outpost.test.ts` checks that
the one in Frozen Outpost is never too steep to walk.

**Unknown Planet's structures share one plan.** `structuresLayout.ts` holds where
every stone, slab and rib goes, with no scenery code in it. The terrain levels the
ground from it, the models are built from it, and `tests/planet.test.ts` uses it to
check that the hanging stair can be climbed without jumping.

### Add something to interact with

For something to read, wrap it in `Inspectable` and give it a title and text. The
journal then records it by itself. For anything else, use `Interactable`:

```tsx
<Interactable id="glade.well" prompt="Look into the well" position={[4, 1.5, 2]} onInteract={...}>
  <mesh ... />
</Interactable>
```

Keep each `id` unique and stable, because saved progress will refer to it.

### Add a place

1. Make `src/world/<id>/` and default-export a `PlaceDefinition` from `index.ts`.
   `src/world/red-frontier` is a good one to copy.
2. Add an `extension.ts` beside it that registers the id, name, description, colour
   and `kind: 'dimension'`. Use `kind: 'beneath'` for a world that no portal leads to.
3. Add a `content.ts` for what needs Three.js: the emblem shown above portals, and any
   items or sounds of its own. Point to it from `extension.ts` with `content`.

The game finds these by itself. Portals outside the Nexus, the journal and saved
games then include the new place. The five portals in the Nexus stay as they are.

Build from the pieces in `world/shared`, and create geometry with `useDisposable`
so it is freed when the player leaves. Leave `SAVE_VERSION` alone: raising it makes
the game ignore everybody's saved progress.

[docs/architecture.md](docs/architecture.md) explains how extensions and mods work, and how to
add to both.

### Make a mod

A mod adds worlds, things and sounds without touching this code. Follow
[Making a mod](docs/making-mods.md). [docs/modding-api.md](docs/modding-api.md) lists everything
a mod can contain.

## Decisions and trade-offs

- **Kinematic character controller**, not a physics-driven capsule. It gives
  precise steps, slopes and stopping, but the explorer cannot push loose objects
  unless that is added on purpose.
- **No model or texture files.** `CLAUDE.md` rules out external assets, so there
  is no GLTF pipeline. Detailed shapes take more code to make.
- **TypeScript 6, not 7.** `typescript-eslint` does not support version 7 yet.
- **Adaptive resolution.** Pixel ratio drops on slower graphics hardware and
  recovers when there is headroom.

In development, `?place=red-frontier` opens a place directly. `?place=glade` opens
the original island, which no portal leads to, and `?place=undermere` skips the climb.

In development, `window.elsewhere` exposes live state for testing. It is left out
of production builds.
