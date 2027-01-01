/**
 * One thing that works others by itself, as a chain (v0.9 E863, ruled 31 Dec 2026, 18:44: "to explain that R2-37, getting energised then
 * switches /1, which then NOTs Fire Alarm activated"): the cause, the relay it pulls in, each contact of it, and what that
 * works. Said the way round that has the first relay in, so what follows is what its contacts do. Data alone.
 */
import type { Out, Through } from "../core/logic";

export interface ChainNode {
  /** What it is: the cause has no `out`. */
  id: string;
  out?: Out;
  /** Whether it's on as the chain's said. */
  on: boolean;
  depth: number;
  row: number;
  /** What works it, by its id, and by which of its contacts: none on a wire straight from the cause. */
  from?: string;
  contact?: string;
}

export function chainOf(t: Through): ChainNode[] {
  const by = new Map(t.effects.map((e) => [e.out.ref, e]));
  const over = (e: Through["effects"][number]) => e.via?.find((v) => v !== e.out.ref && by.has(v)) ?? "";
  const relay = t.effects.find((e) => !over(e) && (e.out.kind === "relay" || e.out.kind === "timer"));
  // The cause as it is when that relay's in.
  const as = relay ? relay.on : true;
  const out: ChainNode[] = [{ id: "", on: as, depth: 0, row: 0 }];
  let row = 0;
  const seen = new Set<string>();
  const go = (from: string, depth: number) => {
    const kids = t.effects.filter((e) => over(e) === from && !seen.has(e.out.ref));
    kids.forEach((e, i) => {
      seen.add(e.out.ref);
      if (i) row++;
      out.push({ id: e.out.ref, out: e.out, on: e.on === as, depth, row, from, ...(from && e.by[0] ? { contact: e.by[0] } : {}) });
      go(e.out.ref, depth + 1);
    });
  };
  go("", 1);
  return out;
}
