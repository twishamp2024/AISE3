# My Find

A template for a mod that adds things to a world that is already there: something to read,
something for the bag, a sound and a script. It works as it is, so try it before you change it.

1. Open the game, select **Mods**, then **Add a folder**, and choose this folder.
2. Select **Allow and add**, then **Restart the game**.
3. Travel to **Red Frontier**. The stones are near the middle.

**Before you share it,** change these in `mod.json`. `id` can never change afterwards, because
saved games use it.

- `id`: your own, such as `lost-letters`
- `name`, `description` and `author`

**To leave something out,** delete its file, its line under `content`, and its name in
`permissions`. Without the sound, also delete `stepSound` from the item, and the script's
`mod.play` line.

The guide is at https://github.com/twishamp2024/AISE3/blob/main/docs/making-mods.md

The game ignores this file. Replace it with your own, or delete it.
