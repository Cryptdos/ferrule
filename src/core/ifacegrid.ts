/**
 * An interface as a grid's row (v0.9 E653): a box's own in its window, and a device's in Devices (E817), said, offered and
 * read alike: its kind, its name, a fibre's connector, an Ethernet port's *Powers it* and a converter's *Upstream*.
 */
import { NET_PORT_KINDS, SWITCH_PORT_KINDS, type PortPatch } from "./equipment";
import { FIBRE_CONNECTORS, type FibreConnector, type NetPort, type NetPortKind } from "./model";
import { OpError } from "./ops";

export type ICol = "kind" | "name" | "connector" | "powers" | "upstream";
export const ifaceCols = (upstream: boolean): { key: ICol; label: string; w: number; drop?: boolean }[] => [
  { key: "kind", label: "Kind", w: 160, drop: true },
  { key: "name", label: "Name", w: 200 },
  { key: "connector", label: "Connector", w: 120, drop: true },
  { key: "powers", label: "Powers it", w: 90 },
  ...(upstream ? [{ key: "upstream" as const, label: "Upstream", w: 90 }] : []),
];
/** The kinds it can be: a switch's Ethernet and fibre alone (v0.9 E662); anything else's, any. */
export const ifaceKinds = (switchOnly: boolean) => (switchOnly ? NET_PORT_KINDS.filter((k) => SWITCH_PORT_KINDS.includes(k.value)) : NET_PORT_KINDS);

const kindLabel = (k: NetPortKind) => NET_PORT_KINDS.find((x) => x.value === k)?.label ?? k;
export const ifaceKind = (s: string): NetPortKind | undefined => NET_PORT_KINDS.find((x) => x.label.toLowerCase() === s.trim().toLowerCase() || x.value === s.trim().toLowerCase())?.value;
const connector = (s: string): FibreConnector | undefined => FIBRE_CONNECTORS.find((x) => x.label.toLowerCase() === s.trim().toLowerCase() || x.value === s.trim().toLowerCase())?.value;

interface ICell {
  text: string;
  tick?: boolean;
  dead?: boolean;
  title?: string;
}
/** Its cells: one that doesn't apply to its kind dead, saying why. `passive`, a patch point's, which nothing powers. */
export function ifaceCells(p: NetPort, passive = false): Record<ICol, ICell> {
  const tick = (on: boolean): ICell => ({ text: on ? "Yes" : "No", tick: on });
  return {
    kind: { text: kindLabel(p.kind) },
    name: { text: p.name },
    connector: p.kind === "fibre" ? { text: FIBRE_CONNECTORS.find((x) => x.value === (p.connector ?? "sfp"))?.label ?? "" } : { text: "", dead: true, title: "A fibre port's alone" },
    powers: p.kind === "ethernet" && !passive ? { ...tick(!!p.powers), title: "Powered over this port (PoE): no + and − of its own. One port at most" } : { text: "", dead: true, title: passive ? "Nothing powers a patch point" : "An Ethernet port's alone" },
    upstream: { ...tick(!!p.upstream), title: "The one it sits on a network by; one at most" },
  };
}
/** What a drop-down cell of it offers. */
export function ifaceChoices(c: string, switchOnly: boolean): { strict: true; list: { text: string }[] } | undefined {
  return c === "kind" ? { strict: true, list: ifaceKinds(switchOnly).map((k) => ({ text: k.label })) } : c === "connector" ? { strict: true, list: FIBRE_CONNECTORS.map((k) => ({ text: k.label })) } : undefined;
}
/** A cell typed, as the change it makes; refused where it says nothing an interface can be. */
export function ifacePatch(c: string, typed: string, switchOnly: boolean): PortPatch {
  const v = typed.trim();
  const yes = /^(yes|y|true|1|✓)$/i.test(v);
  switch (c as ICol) {
    case "kind": {
      const k = ifaceKind(v);
      if (!k) throw new OpError(`"${v}" isn't a kind of interface`);
      if (switchOnly && !SWITCH_PORT_KINDS.includes(k)) throw new OpError("A switch takes Ethernet and fibre interfaces only");
      return { kind: k };
    }
    case "name":
      if (!v) throw new OpError("An interface needs a name");
      return { name: v };
    case "connector": {
      const k = connector(v);
      if (!k) throw new OpError(`"${v}" isn't a connector`);
      return { connector: k };
    }
    case "powers":
      return { powers: yes };
    // One at most (v0.9 E663): ticking one unticks the others, refused where a network leaves from it, saying which.
    default:
      return { upstream: yes };
  }
}
