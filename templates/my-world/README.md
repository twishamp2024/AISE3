# My World

A template for a mod that adds a world. It works as it is, so try it before you change it.

1. Open the game, select **Mods**, then **Add a folder**, and choose this folder.
2. Select **Allow and add**, then **Restart the game**.
3. Travel to any dimension, then use its portal to reach **My Island**.

**Before you share it,** change these in `mod.json`. `id` can never change afterwards, because
saved games use it.

- `id`: your own, such as `foggy-harbour`
- `name`, `description` and `author`

**Then change the world** in `worlds/island.json`. Good first steps are the `text` on the
sign, the `colors` of the ground, and the `count` of each plant.

The guide is at https://github.com/twishamp2024/AISE3/blob/main/docs/making-mods.md

The game ignores this file. Replace it with your own, or delete it.
