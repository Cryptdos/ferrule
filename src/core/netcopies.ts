/**
 * Duplicate ×n on networks (v0.9 E421, ruled 23 Dec 2026 18:49: one feature, Duplicate ×n, its tag and ranges as they
 * are). Copying a device on a network, Duplicate also counts on its addresses (its IP address, its device instance, and
 * its device name, *Room controller {n}*), asks how the copies are kept (*a set*, one row on its network opening to a row
 * each, v0.8 E299, or *each on its own*), warns of addresses past the network's range with *Widen it to /23* (or start
 * lower), and checks each copy as it's made (no instance or address taken). The words and the sums are here; the window
 * is `DuplicateDialog.svelte`.
 */
import type { NetSet, Network, PlantItem, Project } from "./model";
import { plantLabel } from "./model";
import { addressOf, networkMembers, nextValue, protocolFields, setAddress, setNetworkSetting } from "./addresses";
import { netOf, wiredOn } from "./network";
import { addNetSet, addressAt, countedField, devicesOfSets, orderedSets, setNetSetTags, tagAt, updateNetSetName } from "./runs";
import { OpError } from "./ops";

/** A field Duplicate counts on for each copy: from the first copy's value, by its step. */
export interface CopyField {
  key: string;
  label: string;
  kind: "ip" | "int" | "text";
  from: string;
  step: number;
}

/** The network a plant is on: by the drawing's wiring, else in Design (v0.9 E376). */
export function netOfCopy(project: Project, plant: PlantItem | undefined): Network | undefined {
  if (!plant) return undefined;
  const id = netOf(plant, wiredOn(project));
  return id ? project.networks?.find((n) => n.id === id) : undefined;
}

/** The fields counted on (board 3): its IP address, its device instance, its protocol's own address, its device name. */
export function copyFields(project: Project, net: Network, plant: PlantItem): CopyField[] {
  const a = addressOf(plant, net.id);
  const out: CopyField[] = [];
  for (const f of protocolFields(net.protocol).device) {
    if (f.key !== "ip" && f.key !== "instance" && f.key !== "name" && f.unique !== "network") continue;
    const kind = f.kind === "ip" ? "ip" : f.kind === "int" ? "int" : "text";
    const was = a[f.key] ?? "";
    // The first copy's value: the original's counted on by one; a name with its count (*Room controller 2*).
    const from = !was ? "" : kind === "ip" ? addressAt(was, 1) : kind === "int" ? String(Number(was) + 1) : nextValue(was);
    out.push({ key: f.key, label: f.label, kind, from, step: 1 });
  }
  return out;
}

/** Copy k's value of a field (k from 0): counted on by its step; a name's `{n}` its count (1 for the first copy). */
export function copyValue(f: CopyField, k: number): string {
  if (!f.from) return "";
  if (f.kind === "ip") return addressAt(f.from, k * f.step);
  if (f.kind === "int") return /^\d+$/.test(f.from) ? String(Number(f.from) + k * f.step) : f.from;
  return f.from.includes("{n}") ? f.from.replace("{n}", String(k + 1)) : tagAt(f.from, k * f.step);
}

/** Who has a value already: a device on the network (a device instance, anywhere in the project), or a set's device. */
function takenBy(project: Project, net: Network, key: string, v: string): string | undefined {
  const f = protocolFields(net.protocol).device.find((x) => x.key === key);
  if (!v || !f?.unique) return undefined;
  const nets = f.unique === "project" ? (project.networks ?? []) : [net];
  for (const n of nets) {
    for (const m of networkMembers(project, n)) if ((addressOf(m.item, n.id)[key] ?? "") === v) return plantLabel(m.item);
    for (const d of devicesOfSets(n, orderedSets(n, Infinity))) if (d.address[key] === v) return d.tag;
  }
  return undefined;
}

/** Each copy checked as it's made (board 3): what of its addresses is taken already, or given an earlier copy. */
export function copyChecks(project: Project, net: Network, fields: CopyField[], n: number): string[][] {
  const seen = new Map<string, number>();
  return Array.from({ length: n }, (_, k) =>
    fields.flatMap((f) => {
      const v = copyValue(f, k);
      if (!v || f.kind === "text") return [];
      const who = takenBy(project, net, f.key, v);
      if (who) return [`${f.label.toLowerCase()} ${v} is ${who}'s`];
      const was = seen.get(`${f.key}=${v}`);
      seen.set(`${f.key}=${v}`, k);
      return was !== undefined ? [`${f.label.toLowerCase()} ${v} is copy ${was + 1}'s`] : [];
    }),
  );
}

const ipNum = (v: string) => v.split(".").reduce((a, x) => a * 256 + Number(x), 0);
const ipOf = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
function subnetOf(net: Network): { base: number; bits: number } | undefined {
  const m = /^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(net.settings?.subnet ?? "");
  return m ? { base: ipNum(m[1]!), bits: Number(m[2]) } : undefined;
}
const maskOf = (bits: number) => (bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0);
const within = (s: { base: number; bits: number }, v: number) => ((v & maskOf(s.bits)) >>> 0) === ((s.base & maskOf(s.bits)) >>> 0);

/**
 * The copies' IP addresses past the network's subnet (board 3): *10.10.6.1 to 10.10.6.6 are past the network's
 * 10.10.5.0/24*, with how wide the subnet must be for them all (23 bits); none where they fit, or it has no subnet.
 */
export function pastRange(net: Network, fields: CopyField[], n: number): { said: string; widen?: number } | undefined {
  const f = fields.find((x) => x.kind === "ip");
  const s = subnetOf(net);
  if (!f || !f.from || !s) return undefined;
  const ips = Array.from({ length: n }, (_, k) => copyValue(f, k)).filter((v) => /^\d+\.\d+\.\d+\.\d+$/.test(v));
  const past = ips.filter((v) => !within(s, ipNum(v)));
  if (!past.length) return undefined;
  let bits = s.bits;
  while (bits > 8 && !ips.every((v) => within({ base: s.base, bits }, ipNum(v)))) bits--;
  const range = past.length > 1 ? `${past[0]} to ${past[past.length - 1]} are` : `${past[0]} is`;
  return { said: `${range} past the network's ${net.settings!.subnet}`, ...(bits < s.bits && bits > 8 ? { widen: bits } : {}) };
}

/** *Widen it to /23* (board 3): the network's subnet made wide enough, its address the wider one's. */
export function widenSubnet(project: Project, netId: string, bits: number): void {
  const net = project.networks?.find((n) => n.id === netId);
  const s = net && subnetOf(net);
  if (!net || !s) throw new OpError("That network has no subnet to widen");
  setNetworkSetting(project, netId, "subnet", `${ipOf((s.base & maskOf(bits)) >>> 0)}/${bits}`);
}

/** *Each on its own*: each copy given its addresses on the network, counted on (one undo with the copies, the caller's). */
export function addressCopies(project: Project, net: Network, ids: string[], fields: CopyField[]): void {
  ids.forEach((id, k) => {
    const it = project.plant.find((p) => p.id === id);
    if (!it) return;
    // A copy starts with the original's addresses: its own are its count's, the rest dropped where they'd clash.
    if (it.addresses?.[net.id]) it.addresses = { ...it.addresses, [net.id]: {} };
    for (const f of fields) {
      const v = copyValue(f, k);
      if (v) setAddress(project, id, net.id, f.key, v);
    }
  });
}

/**
 * *A set* (board 3, v0.8 E299): the copies kept as one row on its network, opening to a row each, no plant made for
 * each. Its tags counted on from the first where they count by one, else named a row each; its addresses counted.
 */
export function copiesAsSet(project: Project, net: Network, plant: PlantItem, tags: string[], fields: CopyField[]): NetSet {
  if (!tags.length) throw new OpError("Nothing to make: every copy is skipped or dropped");
  const counted = countedField(net.protocol);
  const cf = fields.find((f) => f.key === counted?.key);
  const device = project.devices?.find((d) => d.id === plant.device)?.name ?? plant.description;
  const byOne = tags.every((t, k) => t === tagAt(tags[0]!, k));
  const set = addNetSet(project, net.id, { device, count: tags.length, tagFrom: tags[0]!, ...(cf?.from ? { firstAddress: cf.from, step: cf.step } : {}), description: plant.description });
  if (!byOne) {
    setNetSetTags(project, net.id, set.id, true);
    tags.forEach((tag, i) => updateNetSetName(project, net.id, set.id, i, { tag, ...(cf ? { address: copyValue(cf, i) } : {}) }));
  }
  return set;
}
