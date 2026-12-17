/**
 * Everything one extension has set up, so that all of it can be undone. Things
 * are undone newest first, because later ones may rely on earlier ones.
 */
export class Scope {
  private cleanups: (() => void)[] = [];
  private closed = false;

  add(cleanup: () => void): void {
    // Too late to own anything, so undo it now and do not leak it.
    if (this.closed) cleanup();
    else this.cleanups.push(cleanup);
  }

  /** Undoes everything, even if some of it fails. Returns whatever went wrong. */
  close(): unknown[] {
    this.closed = true;
    const errors: unknown[] = [];
    for (const cleanup of this.cleanups.reverse()) {
      try {
        cleanup();
      } catch (error) {
        errors.push(error);
      }
    }
    this.cleanups = [];
    return errors;
  }
}
