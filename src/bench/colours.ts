/**
 * The fixtures' wires left with no colour, coloured (v0.8 E273): Check now warns of a panel wire with none, as a
 * blank on the print means *the same as its feed* (E268). A wire on a supply takes its conductor's colour; any other
 * (a signal between the controller and plant, a volt-free loop) is pink, a signal's colour. Set as by hand.
 */
import { supplyOf } from "../core/conductors";
import { uncolouredWires } from "../core/checks";
import type { Project } from "../core/model";
import { isFieldWire } from "../core/wires";

export function colourTheRest(p: Project, signal = "Pk"): void {
  for (let guard = 0; guard < 500; guard++) {
    const f = uncolouredWires(p)[0];
    if (!f) return;
    const page = p.pages.find((g) => g.id === f.pageId)!;
    const seg = page.segments.find((s) => s.id === f.ids[0])!;
    const cond = p.conductors.find((c) => c.id === seg.conductor);
    const colour = (cond && supplyOf(p, cond)?.colour) || signal;
    for (const pg of p.pages) for (const s of pg.segments) if (s.conductor === seg.conductor && !s.colour && !isFieldWire(pg, s)) Object.assign(s, { colour, colourSet: true });
  }
}
