/**
 * The plant list's order (v0.9 E297): *Sort by* a tag, a description, a type, a channel, or your own order (as dragged,
 * E315). Numbers sort as numbers in every one (*08A*, *08B*, *09*, *10*), and the same choice picked again reverses it.
 * Only the list is sorted: the project keeps its plant in your order, which is what *Your order* shows.
 */
import { PLANT_MARKS, plantLabel, type PlantItem, type Project } from "./model";

export type PlantSort = "tag" | "description" | "type" | "channel" | "yours";

export const PLANT_SORTS: { key: PlantSort; label: string; hint: string }[] = [
  { key: "tag", label: "Tag", hint: "By its tag, numbers as numbers" },
  { key: "description", label: "Description", hint: "By its description, then its tag" },
  { key: "type", label: "Type", hint: "By what kind of device it is, its mark (Fan, Pump, Valve…), then its tag" },
  { key: "channel", label: "Channel", hint: "By controller and channel, the unwired ones first" },
  { key: "yours", label: "Your order", hint: "As you've put them, by dragging" },
];

/** Text compared as a person reads it: numbers as numbers, case ignored. */
export const natural = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

/** What kind of device it is, as the list sorts it: its mark's name (*Other*'s letters), none last. */
function kindOf(p: PlantItem): string {
  if (!p.mark) return "";
  if (p.mark === "other") return p.markText?.trim() || "Other";
  return PLANT_MARKS.find((m) => m.value === p.mark)?.label ?? p.mark;
}

/**
 * Where its first point on a channel is (v0.9 E297): its controller, its module's slot along the rail and the channel's
 * place on the module, the lowest of its points'; undefined where none is on a channel.
 */
function channelAt(project: Project, p: PlantItem): number[] | undefined {
  let best: number[] | undefined;
  for (const q of p.points ?? []) {
    if (!q.channel) continue;
    const ci = (project.controllers ?? []).findIndex((c) => c.slots.some((s) => s.module === q.channel!.module));
    const c = ci >= 0 ? project.controllers![ci]! : undefined;
    const si = c ? c.slots.findIndex((s) => s.module === q.channel!.module) : -1;
    const m = project.plant.find((x) => x.id === q.channel!.module);
    const ki = m ? (m.points ?? []).findIndex((x) => x.name === q.channel!.point) : -1;
    const at = [ci < 0 ? 1e6 : ci, si < 0 ? 1e6 : si, ki < 0 ? 1e6 : ki];
    if (!best || at[0]! < best[0]! || (at[0] === best[0] && (at[1]! < best[1]! || (at[1] === best[1] && at[2]! < best[2]!)))) best = at;
  }
  return best;
}

/** The plant of one group in the order picked; `desc` reverses it. Your order is the project's. */
export function sortPlant(project: Project, list: PlantItem[], by: PlantSort, desc = false): PlantItem[] {
  const order = new Map(project.plant.map((p, i) => [p.id, i]));
  const tag = (a: PlantItem, b: PlantItem) => natural(plantLabel(a), plantLabel(b)) || order.get(a.id)! - order.get(b.id)!;
  const cmp = (a: PlantItem, b: PlantItem): number => {
    switch (by) {
      case "description":
        return natural(a.description ?? "", b.description ?? "") || tag(a, b);
      case "type": {
        const ka = kindOf(a);
        const kb = kindOf(b);
        if (!ka !== !kb) return ka ? -1 : 1;
        return natural(ka, kb) || tag(a, b);
      }
      case "channel": {
        const ca = channelAt(project, a);
        const cb = channelAt(project, b);
        if (!ca !== !cb) return ca ? 1 : -1;
        if (ca && cb) for (let i = 0; i < 3; i++) if (ca[i] !== cb[i]) return ca[i]! - cb[i]!;
        return tag(a, b);
      }
      case "yours":
        return order.get(a.id)! - order.get(b.id)!;
      default:
        return tag(a, b);
    }
  };
  const out = [...list].sort(cmp);
  return desc ? out.reverse() : out;
}
