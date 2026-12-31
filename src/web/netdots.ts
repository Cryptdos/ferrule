/** What a row of Network's table still needs, each said in its cell's corner (E792), as Equipment's rows say theirs. */
import type { Finding } from "../core/checks";
import type { Project } from "../core/model";
import type { NCol, NRow } from "../core/nettable";
import type { AgainstSheets } from "../core/nettopo";
import type { CellDot } from "./griddots";

export type NetDots = Partial<Record<NCol, CellDot>>;
/** A finding as it's kept by row: Check's, or the network side's own. */
export type NetFinding = Pick<Finding, "level" | "message">;

/** The cell a finding is about, by what it names. */
function colOf(r: NRow, m: string): NCol {
  if (/uplink/i.test(m)) return r.kind === "net" ? "uplinks" : "plug";
  if (/unit load|\bUL\b|more than the bus|segment/i.test(m)) return "used";
  if (/bridg|port|interface/i.test(m) && r.kind === "equip") return "ifs";
  if (/protocol|speaks/i.test(m)) return "protocol";
  if (/device/i.test(m) && r.kind !== "net") return "device";
  return r.kind === "net" ? "network" : "name";
}
export function netDots(project: Project, r: NRow, against: AgainstSheets | undefined, found: readonly NetFinding[] = []): NetDots {
  const out: NetDots = {};
  const net = project.networks?.find((n) => n.id === r.net);
  const it = r.plant ? project.plant.find((p) => p.id === r.plant) : undefined;
  if (r.kind === "net" && net) {
    if (net.kind === "bus" && !net.port) out.plug = { level: "todo", title: "Nothing it leaves from yet: pick the box it comes from" };
    if (net.kind === "bus" && !net.protocol) out.protocol = { level: "todo", title: "Pick what it speaks" };
  }
  if (r.kind === "equip" && it) {
    if (!it.ports?.length) out.ifs = { level: "todo", title: "It has no ports yet: give it its device, or type them (8 × Ethernet)" };
    if (!it.device) out.device = { level: "later", title: "No device yet" };
  }
  if (r.kind === "dev" && it) {
    if (!it.description?.trim() && !it.tag) out.name = { level: "todo", title: "It needs a name, or a tag" };
    if (!it.device) out.device = { level: "later", title: "No device yet" };
  }
  if ((r.kind === "equip" || r.kind === "dev") && !r.net) out.network = { level: "todo", title: "On no network yet: pick it, or type a new one's name" };
  // How it stands with the sheets (E773).
  if (against) out.drawn = { level: against.level === "wrong" ? "error" : "todo", title: against.says };
  for (const f of found) {
    const c = colOf(r, f.message);
    const was = out[c];
    out[c] = { level: f.level === "error" || was?.level === "error" ? "error" : "warning", title: [was && was.level !== "later" ? was.title : "", f.message].filter(Boolean).join("\n") };
  }
  return out;
}
