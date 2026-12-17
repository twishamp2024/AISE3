/** Anything that can be registered needs a stable id and a place in the list. */
export interface Registrable {
  /** Unique and permanent, because saved games refer to it. */
  id: string;
  /** Lower comes first. Ties are settled by id, never by which loaded first. */
  order?: number;
}

const byOrder = (a: Registrable, b: Registrable) =>
  (a.order ?? 0) - (b.order ?? 0) || (a.id < b.id ? -1 : 1);

/**
 * One kind of content, such as places. Systems read from it and never need to
 * know who added what. Extensions add to it through their context, which also
 * takes their additions out again.
 */
export class Registry<T extends Registrable> {
  private readonly entries = new Map<string, { value: T; owner: string }>();
  private sorted: readonly T[] | null = null;
  private readonly kind: string;

  /** `kind` names the content in error messages, for example "place". */
  constructor(kind: string) {
    this.kind = kind;
  }

  /** Adds something and returns a function that removes it. Throws if the id is taken. */
  register(owner: string, value: T): () => void {
    const existing = this.entries.get(value.id);
    if (existing) {
      throw new Error(`The ${this.kind} "${value.id}" is already registered by "${existing.owner}".`);
    }
    const entry = { value, owner };
    this.entries.set(value.id, entry);
    this.sorted = null;
    return () => {
      // Someone else may have taken the id since, so remove only this entry.
      if (this.entries.get(value.id) !== entry) return;
      this.entries.delete(value.id);
      this.sorted = null;
    };
  }

  has(id: string): boolean {
    return this.entries.has(id);
  }

  /** Throws if there is no such thing. Check `has` first for ids from outside. */
  get(id: string): T {
    const entry = this.entries.get(id);
    if (!entry) throw new Error(`There is no ${this.kind} called "${id}".`);
    return entry.value;
  }

  /** The id of the extension that added this, or null. */
  ownerOf(id: string): string | null {
    return this.entries.get(id)?.owner ?? null;
  }

  /** Everything registered, in order. The same array until something changes. */
  all(): readonly T[] {
    this.sorted ??= [...this.entries.values()].map(({ value }) => value).sort(byOrder);
    return this.sorted;
  }
}
