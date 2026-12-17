import type { EmblemPart } from '@/systems/portals/displays';
import type { Mod } from '../modPackage';
import { modded, type ModContext } from '../permissions';
import { additionFrom } from './addition';
import { itemFrom } from './item';
import { partGeometry } from './model';
import { loopFrom, voiceFrom } from './sound';

/** Registers everything in a mod that needs the 3D half of the game. */
export function registerContent(mod: Mod, { id, items, displays, additions, voices, loops }: ModContext): void {
  for (const voice of mod.voices) voices.register(voiceFrom(modded(id, voice.id), voice));
  for (const loop of mod.loops) loops.register(loopFrom(modded(id, loop.id), loop));
  for (const item of mod.items) items.register(itemFrom(modded(id, item.id), item));
  for (const addition of mod.additions) additions.register(additionFrom(modded(id, addition.world), addition));
  for (const { id: world, emblem } of mod.worlds) {
    if (!emblem) continue;
    displays.register({
      id: modded(id, world),
      emblem: () => emblem.map((part, index): EmblemPart => [partGeometry(part, index)]),
    });
  }
}
