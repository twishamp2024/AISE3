# Making a mod

This guide takes you from nothing to a mod that other people can play. You need a text
editor and the game. You do not need the game's source code, and you only need to program
if you want a script.

[modding-api.md](modding-api.md) lists everything a mod can contain. Keep it open beside
this page.

1. [Choose a template](#1-choose-a-template)
2. [Try it](#2-try-it)
3. [Make it yours](#3-make-it-yours)
4. [Change something](#4-change-something)
5. [Add more](#5-add-more)
6. [Share it](#6-share-it)
7. [Update it](#7-update-it)

## What a mod can do

| You want to | Use |
| --- | --- |
| Make a new place to explore | A world |
| Put something in one of the game's worlds | An addition |
| Give explorers something to carry, wear or light their way | An item |
| Make a sound | A voice or a loop |
| React to what the explorer does | A script |

**A mod cannot** change how the explorer looks or moves, add panels or keys, change or remove
what the game already has, or bring its own pictures, 3D models or recordings.

## 1. Choose a template

Download one from the [mods page](https://twishamp2024.github.io/AISE3/mods/) and unzip it.
Both already work.

| Template | What it is |
| --- | --- |
| **My World** | A small island with trees, a path, and a sign to read |
| **My Find** | Stones to look at in Red Frontier, and a bell for the bag, with its own sound and a script |

The two finished mods on that page are good to learn from as well. The Lamplit Fen is a
larger world, and The Wandering Painter adds to three of the game's worlds.

## 2. Try it

1. Open the [game](https://twishamp2024.github.io/AISE3/) and select **Mods**.
2. Select **Add a folder** and choose the folder that has `mod.json` in it. Your browser may
   call this an upload. The files stay on your computer.
3. Select **Allow and add**, then **Restart the game**.
4. Go and look. For **My World**, travel to any dimension first, because the portals in the
   Nexus only lead to the game's own worlds. Then use the portal there to reach **My Island**.

## 3. Make it yours

Open `mod.json` and change four things:

| Field | What to put |
| --- | --- |
| `id` | A name nobody else will use, such as `foggy-harbour`. Lower-case letters, numbers and hyphens |
| `name` | What players see |
| `description` | One or two sentences |
| `author` | Your name, or any name you like. Everybody who adds the mod can see it |

Choose the `id` with care, and never change it once you have shared the mod. Saved games use
it to remember what was found.

To the game, a new `id` is a new mod. Open **Mods** and remove the template, or you will have both.

## 4. Change something

Make one small change at a time, then repeat step 2. Adding the folder again replaces the
old version.

In **My World**, open `worlds/island.json` and try these:

- **Different ground:** in `ground.colors`, change `"main": "grass"` to `"main": "snowField"`.
  Colour names come from the game's [palette](../src/art/palette.ts).
- **More trees:** raise the `count` of `broadleaf`, or change `broadleaf` to `pine`.
- **New words:** change the `text` of the sign.

If something is wrong, the game adds nothing, and says what to fix and where:

```text
worlds/island.json.ground.colors: has an unknown field "mian". Did you mean "main"?
```

"Not valid JSON" usually means a comma is missing between two things, or there is one after
the last.

## 5. Add more

**Something to look at.** Describe its shape under `models`, then place it under `objects`:

```json
"models": {
  "bench": [
    { "shape": "block", "size": [1.6, 0.1, 0.5], "at": [0, 0.45, 0], "color": "wood" },
    { "shape": "block", "size": [0.1, 0.45, 0.4], "at": [-0.65, 0, 0], "color": "woodDark" },
    { "shape": "block", "size": [0.1, 0.45, 0.4], "at": [0.65, 0, 0], "color": "woodDark" }
  ]
},
"objects": [
  {
    "model": "bench", "at": [-4, 2], "turn": 90,
    "read": {
      "id": "bench", "prompt": "Look at the bench", "title": "A bench",
      "text": ["It faces the sea. One end is more worn than the other."]
    }
  }
]
```

**A new file.** Make it, then list it under `content` in `mod.json`. If it is the first of its
kind, also add its [permission](modding-api.md#permissions).

**Working out where things go.** Distances are in metres from the middle of the world. North is
`-z` and east is `+x`. An explorer is 1.8 m tall and starts at the portal.

### Making it belong

The game is calm and made of simple shapes. Mods that fit in do the same:

- Use few, large parts. A tree is a trunk and one or two rocks of leaves.
- Use the palette, with one bright colour for what matters.
- Leave empty space. A path should lead somewhere.
- Write short texts that leave something to wonder about.
- Nothing hurries or frightens the explorer.

## 6. Share it

Before you do:

- [ ] `id`, `name`, `description` and `author` are yours, not the template's.
- [ ] You have walked all the way round, and nothing floats or blocks the way.
- [ ] You have tried it with only this mod installed.
- [ ] `permissions` has nothing you do not use. The game checks this too.
- [ ] Everything in it is your own work, or you have permission to share it.
- [ ] Nothing in it would upset a stranger, and it has nobody's private details.

Then zip the folder and put the zip anywhere people can download it. It works the same from a
website, a chat or a USB stick. Players select **Mods**, then **Add a zip file**.

A `README.md` in the folder is a good place for how to play, how to reach you, and what others
may do with your work. The game ignores it.

### What mods may contain

A mod holds only JSON, and one script if it wants. The game ignores everything else, so
pictures, 3D models, fonts and recordings never load. This keeps every world in the same
low-poly style, and mods small and safe.

Nobody checks mods before people add them. You are responsible for what yours contains.

## 7. Update it

1. Raise `version`: the last number for a fix, the middle one for something new, and the
   first if it could break a mod that depends on yours.
2. If a world changed shape, add `"revision": 2` to it, and raise that each time. Anyone
   who saved there then starts at the portal, not inside a new wall.
3. Keep the `id` of everything that was there before. If you change one, players who found it
   will find it again as something new.
4. Try it by adding it over the old version, then share the new zip.

Players add it the same way as before, and keep what they found.

If your script saves something, expect to be given what an older version saved. Check that each
thing is there before you use it, as in `mod.saved?.visits ?? 0`.

## When something goes wrong

| What you see | What to do |
| --- | --- |
| "There is no mod.json in there" | Choose the folder that has `mod.json` directly inside it |
| "needs version … of the modding API" | The game has changed. Put the version it has in `api`, such as `^0.4.0`, then fix anything it reports |
| "must include …, because the mod …" | Add that word to `permissions` |
| "is listed in mod.json, but is not in the mod" | Check the spelling of the file name, including capitals |
| Your change does not show | Add the folder again, then select **Restart the game** |
| Your world is not in the list | You are in the Nexus. Use a portal in any other world |
| Something you added cannot be seen | It may be inside a hill or a wall. Try another `at` |
| Explorers walk through something | Part of it has `"solid": false`, is very thin, or is an addition that stands close to a portal. Plants made from your own models need `"solid": true` |
| The script does nothing | Open the browser's console, usually with F12. Mistakes in scripts appear there |
| The world runs slowly | Use fewer plants, or fewer parts in each |

Still stuck? [Ask on GitHub](https://github.com/twishamp2024/AISE3/issues). You need a free
account.
