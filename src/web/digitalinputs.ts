/**
 * What digital inputs take (v0.9 E133), as two lines of a property list (ruled 30 Dec 2026, 13:25), a module's and a device's
 * alike (R8): the voltage they put on a volt-free contact to read it, and the voltages they read. The one they put on, they
 * read, ticked and not taken off.
 */
import type { GridRow } from "../core/grid";
import { DIGITAL_COMMON, digitalVoltage, sortDigital } from "../core/model";
import { OpError } from "../core/ops";

const why = (t: string) => `${t} isn't a voltage with AC or DC: type it as 12 V DC`;
export function digitalLines(o: { wets?: string; reads: string[] }): GridRow[] {
  const all = sortDigital([...DIGITAL_COMMON, ...o.reads, ...(o.wets ? [o.wets] : [])]);
  return [
    { id: "diWets", category: "", label: "Wetting voltage", value: o.wets ?? "", editor: { kind: "combo", options: all.map((v) => ({ value: v, label: v })), placeholder: "Not said" }, why: "What it puts on a volt-free contact to read it. Picked, or typed with AC or DC" },
    { id: "diReads", category: "", label: "Reads", value: sortDigital([...o.reads, ...(o.wets ? [o.wets] : [])]).join(", "), editor: { kind: "many", options: all.map((v) => ({ value: v, label: v, ...(v === o.wets ? { off: "It wets at this, so it reads it" } : {}) })), placeholder: "Not said", other: "Another: 60 V DC" }, why: "The voltages it reads. A point that puts out a voltage is offered only channels that read it" },
  ];
}
/** A line's change: refused, and why, where it isn't a voltage. */
export function digitalPatch(id: "diWets" | "diReads", value: string, wets?: string): { diWets?: string | null; diReads?: string[] | null } {
  if (id === "diWets") {
    const v = value.trim() ? digitalVoltage(value) : undefined;
    if (value.trim() && !v) throw new OpError(why(value.trim()));
    return { diWets: v ?? null };
  }
  const list = value.split(", ").filter(Boolean).map((t) => {
    const v = digitalVoltage(t);
    if (!v) throw new OpError(why(t));
    return v;
  });
  const own = sortDigital(list).filter((v) => v !== wets);
  return { diReads: own.length ? own : null };
}
