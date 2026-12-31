/**
 * What a controller map shows (E742, ruled 30 Dec 2026, 13:37): its modules in rail order as ever, and with *Show IO
 * assignments* a line a channel under each, so the whole of the panel's IO is read on one sheet, nothing missed.
 */
import { channelTypes } from "./design";
import type { Element, IoPoint, PlantItem, Project } from "./model";
import { portsOf } from "./moduleports";
import { controllerById, controllerMapEntries, moduleType, viewsOf, channelSays } from "./modules";
import { terminalLabel } from "./terminals";
import { plantLabel } from "./model";
import type { MapEntry } from "./symbols";

/** What's at the other end of a port's wires, by its name and its port (*Patch point 1 ETH1*), or its terminal's tag; none, it isn't wired. */
function wiredTo(project: Project, m: PlantItem, pins: readonly string[]): string {
  const mine = new Set(viewsOf(project, m.id).map((v) => v.el.id));
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  let said = "";
  for (const c of project.conductors) {
    if (!c.terminals.some(([id, t]) => mine.has(id) && pins.includes(t))) continue;
    for (const [id, t] of c.terminals) {
      const el = mine.has(id) ? undefined : els.get(id);
      const it = el?.symbol === "plant-view" ? project.plant.find((p) => p.id === el.params.plant) : undefined;
      if (it) return `${it.tag || it.description || plantLabel(it)} ${terminalLabel(it, t)}`.trim();
      if (el?.tag && !said) said = el.tag;
    }
    said ||= "Wired";
  }
  return said;
}

/** The boxes of a map as it's set: its controller's, or the first one's. */
export function mapEntriesOf(project: Project, el: Element): MapEntry[] {
  const id = String(el.params.ctrl ?? "");
  const out = controllerMapEntries(project, id);
  if (el.params.io !== true) return out;
  const on = new Map<string, { plant: PlantItem; point: IoPoint }>();
  for (const plant of project.plant) if (!plant.module) for (const point of plant.points ?? []) if (point.channel) on.set(`${point.channel.module}|${point.channel.point}`, { plant, point });
  const slots = (controllerById(project, id) ?? project.controllers?.[0])?.slots ?? [];
  return out.map((e, i) => {
    const m = project.plant.find((p) => p.id === slots[i]?.module);
    if (!m) return e;
    const io = (m.points ?? []).filter((q) => channelTypes(m, q).length).map((q) => {
      const x = on.get(`${m.id}|${q.name}`);
      return { ch: q.name, on: x ? `${plantLabel(x.plant)} ${x.point.name}` : q.label || "SPARE", signal: x ? channelSays(project, m, q, x.point) : "" };
    });
    // A host or an adapter (E742, ruled 30 Dec 2026, 15:07): each port, with the LAN or the bus on it.
    if (!moduleType(m.module!.type).channels) {
      const nets = (project.networks ?? []).filter((n) => n.port?.plant === m.id);
      const ports = portsOf(m);
      const names = [...new Set([...ports.map((q) => q.name), ...nets.map((n) => n.port!.group)])];
      io.push(...names.map((ch) => {
        const mine = nets.filter((n) => n.port!.group === ch);
        // Wired on the drawing with no network on it, it isn't spare (30 Dec 2026, 16:14): what's at its other end.
        const pins = ports.find((q) => q.name === ch)?.pins ?? [];
        return { ch, on: mine.map((n) => n.name).join(", ") || wiredTo(project, m, pins) || "SPARE", signal: [...new Set(mine.map((n) => n.protocol))].join(", ") };
      }));
    }
    return { ...e, io };
  });
}
