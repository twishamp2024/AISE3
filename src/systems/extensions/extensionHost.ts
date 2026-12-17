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

interface Running {
  extension: Extension;
  scope: Scope;
  /** Set once its content has been asked for. */
  content?: Promise<ExtensionStatus>;
}

const ACTIVE: ExtensionStatus = { state: 'active' };
const failed = (error: unknown): ExtensionStatus => ({
  state: 'failed', reason: error instanceof Error ? error.message : String(error),
});

/**
 * Starts and stops extensions. One that fails is undone completely and
 * reported, and the rest carry on.
 */
export class ExtensionHost {
  private readonly running = new Map<string, Running>();

  activate(extension: Extension): ExtensionStatus {
    const problem = manifestProblem(extension.manifest);
    if (problem) return failed(problem);
    const { id } = extension.manifest;
    if (this.running.has(id)) return failed(`An extension with the id "${id}" is already active.`);

    const scope = new Scope();
    try {
      extension.activate(createContext(id, scope));
    } catch (error) {
      report(id, scope.close());
      return failed(error);
    }
    this.running.set(id, { extension, scope });
    return ACTIVE;
  }

  /**
   * Downloads and registers an extension's content, once. If that fails, only
   * the content is undone: a world whose models are missing is still a world,
   * and explorers must not lose their place in it.
   */
  loadContent(id: string): Promise<ExtensionStatus> {
    const entry = this.running.get(id);
    if (!entry) return Promise.resolve(failed(`The extension "${id}" is not active.`));
    entry.content ??= this.registerContent(id, entry);
    return entry.content;
  }

  private async registerContent(id: string, entry: Running): Promise<ExtensionStatus> {
    const { extension: { content }, scope } = entry;
    if (!content) return ACTIVE;
    const part = new Scope();
    try {
      const { default: register } = await content();
      if (this.running.get(id) !== entry) return failed('It was stopped before its content arrived.');
      scope.add(() => report(id, part.close()));
      register(createContext(id, part));
      return ACTIVE;
    } catch (error) {
      report(id, part.close());
      return failed(error);
    }
  }

  /** Undoes everything the extension set up. Does nothing if it is not active. */
  deactivate(id: string): void {
    const entry = this.running.get(id);
    if (!entry) return;
    this.running.delete(id);
    report(id, entry.scope.close());
  }

  isActive(id: string): boolean {
    return this.running.has(id);
  }

  /** The ids of everything active, in the order it started. */
  get active(): string[] {
    return [...this.running.keys()];
  }
}

function report(id: string, errors: unknown[]): void {
  for (const error of errors) console.error(`The extension "${id}" did not shut down cleanly.`, error);
}

export const extensionHost = new ExtensionHost();
