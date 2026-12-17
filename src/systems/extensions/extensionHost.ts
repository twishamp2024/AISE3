import { createContext, type Extension, type ExtensionManifest } from './extension';
import { Scope } from './scope';

export type ExtensionStatus =
  | { state: 'active' }
  /** `reason` is written for people to read. */
  | { state: 'failed'; reason: string };

const ID = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const VERSION = /^\d+\.\d+\.\d+$/;

/** Says what is wrong with a manifest, or null if nothing is. */
export function manifestProblem({ id, name, version }: ExtensionManifest): string | null {
  if (!ID.test(id)) return `"${id}" is not a valid id. Use lower-case letters, numbers, dots and hyphens.`;
  if (!name.trim()) return 'It has no name.';
  if (!VERSION.test(version)) return `"${version}" is not a valid version. Use three numbers, such as 1.0.0.`;
  return null;
}

/**
 * Starts and stops extensions. One that fails is undone completely and
 * reported, and the rest carry on.
 */
export class ExtensionHost {
  private readonly scopes = new Map<string, Scope>();

  activate({ manifest, activate }: Extension): ExtensionStatus {
    const problem = manifestProblem(manifest);
    if (problem) return { state: 'failed', reason: problem };
    const { id } = manifest;
    if (this.scopes.has(id)) {
      return { state: 'failed', reason: `An extension with the id "${id}" is already active.` };
    }

    const scope = new Scope();
    try {
      activate(createContext(id, scope));
    } catch (error) {
      report(id, scope.close());
      return { state: 'failed', reason: error instanceof Error ? error.message : String(error) };
    }
    this.scopes.set(id, scope);
    return { state: 'active' };
  }

  /** Undoes everything the extension set up. Does nothing if it is not active. */
  deactivate(id: string): void {
    const scope = this.scopes.get(id);
    if (!scope) return;
    this.scopes.delete(id);
    report(id, scope.close());
  }

  isActive(id: string): boolean {
    return this.scopes.has(id);
  }
}

function report(id: string, errors: unknown[]): void {
  for (const error of errors) console.error(`The extension "${id}" did not shut down cleanly.`, error);
}

export const extensionHost = new ExtensionHost();
