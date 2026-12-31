/**
 * What's asked of one file at a time, in the order it's asked (v0.9 E835): each change is made to what the last one left.
 * Two at the same moment once wrote over each other, and both were told they'd been saved.
 */
export class Turns {
  private last = new Map<string, Promise<unknown>>();

  take<T>(key: string, fn: () => T | Promise<T>): Promise<T> {
    const run = (this.last.get(key) ?? Promise.resolve()).catch(() => {}).then(fn);
    this.last.set(key, run);
    // Let go of once it's done, unless another's waiting on it.
    const done = () => void (this.last.get(key) === run && this.last.delete(key));
    run.then(done, done);
    return run;
  }
}
