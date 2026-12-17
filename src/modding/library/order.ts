import type { ModManifest } from '../manifest';
import { satisfies } from '../version';

type Needs = Pick<ModManifest, 'id' | 'name' | 'version' | 'dependencies' | 'conflicts'>;

export interface Plan {
  /** Every mod that can start, after everything it depends on. */
  order: string[];
  /** Why each of the others cannot, written for players. */
  blocked: Map<string, string>;
}

/**
 * Decides which mods can start, and in what order. `others` names mods that are
 * installed but will not start, with the reason, such as "is switched off".
 * The same mods always give the same order, however they were installed.
 */
export function planOrder(mods: readonly Needs[], others: ReadonlyMap<string, string> = new Map()): Plan {
  const byId = new Map([...mods].sort((a, b) => (a.id < b.id ? -1 : 1)).map((mod) => [mod.id, mod]));
  const order: string[] = [];
  const blocked = new Map<string, string>();
  const done = new Set<string>();

  const problemWith = (id: string, range: string): string | null => {
    const mod = byId.get(id);
    if (!mod) return others.has(id) ? `It needs "${id}", which ${others.get(id)}.` : `It needs "${id}", which is not installed.`;
    if (!satisfies(mod.version, range)) return `It needs version ${range} of ${mod.name}, but ${mod.version} is installed.`;
    return blocked.has(id) ? `It needs ${mod.name}, which could not start.` : null;
  };

  const visit = (mod: Needs, trail: readonly string[]): void => {
    if (done.has(mod.id)) return;
    const start = trail.indexOf(mod.id);
    if (start >= 0) {
      const circle = trail.slice(start);
      const names = circle.map((id) => byId.get(id)!.name).join(', ');
      for (const id of circle) blocked.set(id, circle.length > 1 ? `These need each other, so none can start first: ${names}.` : 'It needs itself.');
      return;
    }
    const needs = [...mod.dependencies].sort(([a], [b]) => (a < b ? -1 : 1));
    for (const [id] of needs) {
      const dependency = byId.get(id);
      if (dependency) visit(dependency, [...trail, mod.id]);
    }
    if (done.has(mod.id)) return;
    done.add(mod.id);
    // Whoever says so steps aside, so which of the two was installed first never matters.
    const rival = [...mod.conflicts].map(([id, range]) => ({ mod: byId.get(id), range }))
      .find((each) => each.mod && satisfies(each.mod.version, each.range))?.mod;
    if (rival && !blocked.has(mod.id)) blocked.set(mod.id, `It does not work with ${rival.name}. Switch one of them off.`);
    for (const [id, range] of needs) {
      if (blocked.has(mod.id)) break;
      const problem = problemWith(id, range);
      if (problem) blocked.set(mod.id, problem);
    }
    if (!blocked.has(mod.id)) order.push(mod.id);
  };
  for (const mod of byId.values()) visit(mod, []);
  return { order, blocked };
}
