/**
 * The fixtures' wires left with no colour, coloured (v0.8 E273): Check warns of a panel wire with none, as a blank on the
 * print means *the same as its feed* (E268).
 *
 * **Signals are pink and external extra-low voltages violet, 0.75 mm²; external low ones yellow, 1.0 mm²,** in *Supplies*'
 * built-in rows (v0.9 E921, E952): a wire between the controller and plant, and a voltage someone else's the panel only switches, take
 * their row's by themselves. Anything else still with none takes its supply's, or pink, set as by hand.
 */
import { supplyOf } from "../core/conductors";
import { uncolouredWires } from "../core/checks";
import type { Project } from "../core/model";
import { setWireRow } from "../core/ops";
import { isFieldWire } from "../core/wires";

export function colourTheRest(p: Project, signal = "Pk"): void {
  setWireRow(p, "signals", { colour: signal, size: "0.75" });
  setWireRow(p, "external-elv", { colour: "Vt", size: "0.75" });
  setWireRow(p, "external-lv", { colour: "Ye", size: "1.0" });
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
