# Modding API reference

Version **0.4.0**. A preview: **formats may still change**, and a mod may then need an
update. From 1.0.0 on, mods will keep working.

A mod is a folder of JSON files. It describes worlds, things and sounds, and the game
builds them. Every shape is faceted, so everything looks like it belongs.

It can also have one [script](#scripts), which reacts to what the explorer does. A script
runs in a sandbox. It cannot read saves, use the network or change the game's own worlds.

The example on this page is a complete mod. The game's tests read it from here. There are
two more in [`mods/`](../mods), which you can [download](https://twishamp2024.github.io/AISE3/mods/):

- [The Lamplit Fen](../mods/lamplit-fen) is a new world, with a find and a script.
- [The Wandering Painter](../mods/wandering-painter) adds things to three of the game's worlds.

**New to this?** Start with [Making a mod](making-mods.md), which begins from a template.

## Trying your mod

1. Open the game and select **Mods** on the title screen.
2. Select **Add a folder**, then choose the folder with `mod.json` in it. If anything is
   wrong, the game lists every problem and where it is.
3. Select **Allow and add**, then **Restart the game**.

After a change, add the folder again. It replaces the last version.

To share a mod, zip its folder. Players select **Add a zip file**. A zip may hold other
files too, such as a readme. The game only reads `mod.json` and what it lists.

## `mod.json`

```json mod.json
{
  "id": "quiet-orchard",
  "name": "The Quiet Orchard",
  "version": "1.0.0",
  "api": "^0.4.0",
  "description": "A small island of fruit trees, and something left behind in them.",
  "author": "A gardener",
  "permissions": ["worlds", "items", "sounds", "script"],
  "content": {
    "worlds": ["worlds/orchard.json"],
    "items": ["items/pear.json"],
    "sounds": ["sounds/orchard.json"],
    "script": "script.js"
  }
}
```

| Field | Meaning |
| --- | --- |
| `id` | Lower-case letters, numbers and hyphens. **Never change it:** saved games use it |
| `version` | Three numbers |
| `api` | The versions of this API it works with |
| `permissions` | What it asks the player for |
| `dependencies` | Other mods it needs, such as `{ "stone-set": "^1.2.0" }` |
| `optionalDependencies` | Mods whose worlds it adds to [if they are there](#working-with-other-mods) |
| `conflicts` | Mods it does not work with |
| `content` | Its files. Anything not listed is ignored |

`api` also decides which versions of the game a mod works in. Each game has one version of
this API, so there is no separate field for the version of the game.

### Permissions

| Permission | The player is told |
| --- | --- |
| `worlds` | Add worlds: new places that portals can take you to |
| `additions` | Add things to other worlds: new things to look at and find in worlds that are already there |
| `items` | Add things for your bag: things to find, carry and use |
| `sounds` | Add sounds: sounds for its own worlds and things |
| `script` | React to what you do: it runs a small program that is told where you go and what you find. The program cannot reach your saves or the internet |

Ask for exactly what you use. Asking for too little or too much is an error.

### Versions

| Range | Allows |
| --- | --- |
| `1.2.0` | Only that one |
| `~1.2.0` | 1.2.0 or later, below 1.3.0 |
| `^1.2.0` | 1.2.0 or later, below 2.0.0 |
| `^0.4.0` | 0.4.0 or later, below 0.5.0: anything may change before 1.0.0 |
| `>=1.2.0` | 1.2.0 or later |
| `*` | Any |

Use `^` with the version you wrote for.

## Names

Give each world, item and sound a short `id`, such as `pear`. The game calls it
`quiet-orchard:pear`, so mods never clash with each other or with the game.

To use something, write its short name. Your own things are found first, then the game's.
For something in another mod, list it in `dependencies` and write `other-mod:name`.

A mod can only leave its own finds in a world, or those of a mod it depends on. It can never
leave the game's, such as the lamp.

### Working with other mods

All three fields name mods and the versions meant, such as `{ "stone-set": "^1.2.0" }`.

| Field | What it does |
| --- | --- |
| `dependencies` | This mod starts after those, and may use their things. It does not start at all if one is missing, switched off, the wrong version or broken, or if two mods need each other |
| `optionalDependencies` | This mod may have [additions](#things-for-other-worlds) to their worlds. Without the other mod, those are left out and the rest starts. Nothing else of theirs can be used |
| `conflicts` | This mod does not start while a mod named here is switched on. The player is told to switch one of them off |

## Worlds

Positions are in metres from the middle of the world. North is `-z`, and east is `+x`.
Angles are in degrees.

```json worlds/orchard.json
{
  "id": "orchard",
  "name": "The Quiet Orchard",
  "description": "Pear trees, and the sea on every side.",
  "accent": "#f2c14e",
  "radius": 30,
  "ground": {
    "height": 1.5,
    "rolling": { "height": 0.5, "width": 28 },
    "hills": [{ "at": [-12, -14], "radius": 11, "height": 3.5 }],
    "flats": [{ "at": [9, -8], "radius": 4, "height": 1.8 }],
    "colors": {
      "main": "grass", "patches": "grassLight", "path": "path", "cliff": "cliff", "shore": "sand"
    }
  },
  "water": { "level": 0 },
  "paths": [[[0, 15], [2, 6], [8, -4]], [[2, 6], [-8, -6]]],
  "portal": { "at": [0, 18], "facing": 180 },

  "sky": { "top": "skyTop", "middle": "skyMiddle", "horizon": "skyHorizon" },
  "bodies": [{ "toward": 20, "up": 24, "radius": 22, "light": "moon", "shade": "moonShade" }],
  "haze": { "color": "haze", "near": 55, "far": 320 },
  "sun": { "color": "sunlight", "strength": 2.7 },
  "soft": { "sky": "skylight", "ground": "groundlight", "strength": 2.4 },
  "clouds": { "light": "cloud", "shade": "cloudShade" },
  "motes": { "color": "petalWhite", "drift": [0.4, -0.15, 0.1] },
  "horizon": {
    "shape": "peak", "height": [20, 45], "light": "mountain", "shade": "mountainShade", "cap": "snow"
  },

  "models": {
    "pear-tree": [
      { "shape": "column", "size": [0.4, 1.8, 0.4], "taper": 0.7, "wear": 0.1, "color": "trunk" },
      {
        "shape": "rock", "size": [2.6, 2.2, 2.6], "at": [0, 1.5, 0], "wear": 0.08,
        "color": ["leafLight", "leaf", "grassDeep"]
      },
      { "shape": "crystal", "size": [0.18, 0.26, 0.18], "at": [0.9, 1.6, 0.6], "color": "petalGold", "solid": false },
      { "shape": "crystal", "size": [0.18, 0.26, 0.18], "at": [-0.7, 1.5, 0.9], "color": "petalGold", "solid": false }
    ],
    "press": [
      { "shape": "block", "size": [2, 0.4, 1.4], "color": "woodDark" },
      { "shape": "column", "size": [1.1, 0.8, 1.1], "at": [0, 0.4, 0], "sides": 9, "color": "wood" },
      { "shape": "block", "size": [0.2, 2.2, 0.2], "at": [-0.8, 0.4, 0], "color": "wood" },
      { "shape": "block", "size": [0.2, 2.2, 0.2], "at": [0.8, 0.4, 0], "color": "wood" },
      { "shape": "block", "size": [2, 0.22, 0.3], "at": [0, 2.5, 0], "color": "woodDark" },
      { "shape": "ring", "size": [0.5, 0.5, 0.08], "at": [0, 2.75, 0], "color": "brass" }
    ]
  },
  "objects": [
    {
      "model": "press", "at": [9, -8], "turn": 35,
      "read": {
        "id": "press", "prompt": "Look at the press", "title": "The cider press",
        "text": ["The boards are still sweet. Somebody has oiled the screw, not long ago."]
      },
      "hum": { "loop": "hive", "level": 0.12, "reach": 9 }
    }
  ],
  "plants": [
    { "what": "pear-tree", "count": 26, "size": [0.85, 1.3], "spacing": 4, "solid": true },
    { "what": "rock", "count": 12, "size": [0.3, 0.9], "spacing": 3 },
    { "what": "grass", "count": 240, "size": [0.7, 1.4] },
    { "what": "flower", "colors": ["petalWhite"], "count": 60, "near": { "at": [-8, -6], "radius": 10 } }
  ],
  "finds": [{ "item": "pear", "at": [-10, -10], "above": 0.12, "turn": 30 }],
  "emblem": [
    { "shape": "column", "size": [0.08, 0.26, 0.08], "color": "trunk" },
    { "shape": "rock", "size": [0.42, 0.36, 0.42], "at": [0, 0.2, 0], "color": "leaf" }
  ],

  "sound": {
    "air": [{ "noise": "pink", "pitch": 420, "level": 0.16, "gusts": { "depth": 0.7, "seconds": 16 } }],
    "chords": [[48, 55, 60, 64], [45, 52, 57, 64], [53, 60, 65, 69]],
    "calls": [
      { "voice": "songbird", "every": [6, 16], "level": 0.05 },
      { "voice": "pear-bell", "every": [9, 24], "level": 0.08, "echo": 0.6, "notes": [72, 76, 79, 84] }
    ],
    "ground": "grass",
    "built": "wood"
  }
}
```

| Field | Meaning |
| --- | --- |
| `radius` | How far explorers can walk from the middle: 15 to 45 |
| `revision` | Raise it when the world changes shape, so nobody resumes inside a new wall |
| `ground.hills`, `ground.flats` | Rises and hollows, and level places to build on |
| `ground.ridge` | Height of the cliffs around the edge. Leave it out for a shore, which needs `water` |
| `portal` | The way in and out. `facing` 0 looks south, and 90 looks east |
| `sky`, `haze`, `sun`, `soft` | Light and air. `soft` is the light in the shadows |
| `clouds`, `motes`, `bodies`, `horizon` | Optional: clouds, specks in the air, planets, and far-off land |
| `models` | Shapes used by this world |
| `objects` | One model in one place. `read` makes it something to look at, and the journal keeps it |
| `plants` | Many of one thing, placed at random and clear of paths, objects and the portal. Your own models need `"solid": true` to be bumped into |
| `lanterns` | Up to four that can be lit, such as `{ "id": "porch", "at": [3, 4], "above": 2.2 }` |
| `finds` | Your items, waiting to be found |
| `emblem` | A tiny model above portals that lead here. It takes the colour of `accent` |

**Heights are measured from the ground**, so `above` is 0 for something standing on it.

**Plants from the game:** `pine`, `broadleaf`, `palm`, `cactus`, `giant-cap`, `bush`,
`rock`, `grass`, `flower`.

**Surfaces** for `ground` and `built`: `grass`, `sand`, `snow`, `ice`, `stone`, `wood`,
`gravel`, `moss`.

## Things for other worlds

A mod can put things in a world that is already there: one of the game's, or a world of a
mod in its `dependencies` or `optionalDependencies`. List the files under `"additions"` in `content`.

```json
{
  "world": "red-frontier",
  "models": {
    "cairn": [{ "shape": "rock", "size": [0.8, 0.6, 0.8], "color": "mesa" }]
  },
  "objects": [{
    "model": "cairn", "at": [2, 4.4],
    "read": {
      "id": "cairn", "prompt": "Look at the stones", "title": "A pile of stones",
      "text": ["Somebody stopped here and wanted to remember it."]
    }
  }]
}
```

| Field | Meaning |
| --- | --- |
| `world` | `nexus`, `forgotten-ruins`, `red-frontier`, `frozen-outpost`, `iron-district`, `unknown-planet`, or `other-mod:world` |
| `models`, `objects`, `finds` | The same as in a world |

Use one file for each world. Everything stands on the ground, not on floors or roofs, so
walk around and check that nothing is inside a wall.

Nothing that was there can be moved or taken away. If something solid is in front of a
portal, or where an explorer appears, they can walk through it.

## Models

A model is a list of up to 60 parts.

| Field | Meaning |
| --- | --- |
| `shape` | `block`, `column`, `cone`, `crystal`, `rock` or `ring` |
| `size` | Width, height and depth |
| `at` | The middle of its base |
| `turn` | Turns about x, y and z |
| `color` | One colour, or `[top, side, underside]` |
| `sides` | 3 to 12, for a column or cone |
| `taper` | Width of the top as a share of the base, for a block or column |
| `wear` | How rough it is, from 0 to 0.4 |
| `glows` | Shines in the dark |
| `solid` | `false` lets explorers walk through it. Rings are never solid |

**Colours** are names from the game's [palette](../src/art/palette.ts), which suit it
best, or `"#rrggbb"`.

## Items

```json items/pear.json
{
  "id": "pear",
  "name": "Brass pear",
  "does": "Chimes softly as you walk.",
  "prompt": "Pick up the pear",
  "text": ["A pear made of brass, as heavy as a real one. It rings when you turn it over."],
  "model": [
    { "shape": "rock", "size": [0.16, 0.16, 0.16], "at": [0, -0.24, 0], "color": "brass" },
    { "shape": "cone", "size": [0.1, 0.12, 0.1], "at": [0, -0.12, 0], "color": "brass" },
    { "shape": "column", "size": [0.015, 0.05, 0.015], "at": [0, -0.03, 0], "sides": 4, "color": "trunk" }
  ],
  "worn": { "at": [0.25, 0.28, 0.2], "swings": true },
  "stepSound": "pear-bell"
}
```

`worn.at` is measured from the explorer's hips: `x` is to their right, `y` is up, and the
pack is on `+z`. Something that hangs should hang down from its origin, as this one does.

`effects` can include `light`, `drift` (float gently down) and `compass`.

## Sounds

```json sounds/orchard.json
{
  "voices": [
    {
      "id": "pear-bell",
      "level": 0.06,
      "tones": [
        { "attack": 0.012, "decay": 1.8 },
        { "times": 2.4, "level": 0.25, "decay": 0.8 }
      ]
    }
  ],
  "loops": [{ "id": "hive", "seconds": 6, "notes": [45, 52, 57] }]
}
```

A **voice** is a short sound made of `tones` and `hisses`. A tone without a `note` plays
the one the world asks for. `times` multiplies the pitch, for overtones. `slide` is where
the pitch ends, as a multiple of where it began.

A **loop** is a steady hum for an object. Notes are MIDI numbers: 60 is middle C.

**Voices from the game** include `chime`, `pluck`, `songbird`, `dove`, `insects`, `drip`,
`creak` and `longCall`. **Loops:** `fire` and `portal`.

Nothing can start suddenly or be very loud. This is a calm game.

## Scripts

```js script.js
// Saved from last time, or null.
let visits = mod.saved?.visits ?? 0;

mod.on('place:entered', ({ place }) => {
  if (place !== 'quiet-orchard:orchard') return;
  visits += 1;
  mod.save({ visits });
  if (visits === 2) mod.say('The gate has been oiled since you were last here.');
});

mod.on('item:found', ({ item }) => {
  if (item !== 'quiet-orchard:pear') return;
  mod.play('pear-bell');
  mod.say('Somewhere in the trees, another bell answers.');
});
```

A script is one ordinary JavaScript file. All it can use from the game is `mod`:

| | |
| --- | --- |
| `mod.on(event, handler)` | Calls `handler` each time something happens |
| `mod.say(text)` | Shows a line of up to 140 characters, with the mod's name |
| `mod.play(voice)` | Plays one of your voices, or the game's |
| `mod.save(value)` | Keeps any JSON value for next time, in place of the last one |
| `mod.saved` | What was saved before this game started, or `null` |
| `mod.id` | Your mod's id |

| Event | `handler` is given |
| --- | --- |
| `place:entered`, `place:left` | `place` |
| `object:used` | `id`, `place` |
| `object:inspected` | `id`, `place`, `title` |
| `item:found` | `item`, `place` |
| `photo:taken` | `place` |

Events come from everywhere, so check the id. The ids here are always full ones.

Timers work. There is no page, network, storage, `import` from an address or `eval`.

**When a script goes wrong,** only the script is affected. A mistake in a handler is reported
in the browser's console, up to 50 times, and the script carries on. A script is stopped for
good if it cannot start, sends more than 100 messages in a second, or does not answer for
about 16 seconds, as in an endless loop. The worlds, items and sounds of the mod still work.

## Limits

| | Most |
| --- | --- |
| Files in one mod | 8 worlds, 12 additions, 24 items, 8 sound files, 1 script |
| Size of one mod | 2,000,000 characters, in a zip of up to 20 MB and 2,000 files |
| Size of a script | 100,000 characters |
| What a script can save | 32,000 characters |
| Lines a script can show | 20 in a minute |
| Facets in one world | 250,000, not counting the ground |
| Solid parts and plants in one world | 600 |
| Objects in one world | 200 |
| Added to another world | 40 objects, 4 finds, 20,000 facets, 80 solid parts |
| Depth of water to wade through | 1.25 m |

Text cannot contain characters that nobody can see, apart from those that emoji and some
languages need.

Explorers walk through solid parts that are extremely thin, because the physics engine
cannot use them.

The game refuses a mod with anything wrong in it, and says what and where:

```text
worlds/orchard.json.ground.hills[0].radius: must be from 3 to 40, but is 90.
worlds/orchard.json.ground.colors: has an unknown field "clif". Did you mean "cliff"?
```
