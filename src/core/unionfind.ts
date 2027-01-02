/**
 * Union-find over string keys (v0.9 E382: one for the four copies that grew in `conductors.ts`, `sim.ts`,
 * `supplies.ts` and `supplyload.ts`). `union(a, b)` joins a's group onto b's, as each copy did, so a group's root is
 * what it always was; `find` compresses the path it walks, which changes no root.
 */
export class UnionFind {
  private parent = new Map<string, string>();
  has(x: string): boolean {
    return this.parent.has(x);
  }
  add(x: string): void {
    if (!this.parent.has(x)) this.parent.set(x, x);
  }
  find(x: string): string {
    let r = x;
    for (let up = this.parent.get(r); up !== undefined && up !== r; up = this.parent.get(r)) r = up;
    // Path compression: the next find is one step.
    let y = x;
    while (y !== r) {
      const next = this.parent.get(y)!;
      this.parent.set(y, r);
      y = next;
    }
    return r;
  }
  union(a: string, b: string): void {
    this.add(a);
    this.add(b);
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
  /** Every group, each in the order its keys were first added. */
  groups(): string[][] {
    const out = new Map<string, string[]>();
    for (const x of this.parent.keys()) {
      const r = this.find(x);
      out.get(r)?.push(x) ?? out.set(r, [x]);
    }
    return [...out.values()];
  }
}
