/**
 * Networks from a sheet (v0.9 E340, N7): the import is for the hierarchy, the addresses and the standard, frequent
 * network data; anything niche or out of the usual is set in the app. A row is a device on a network: *Network*,
 * *Kind*, *Protocol*, *Parent*, *Tag*, *Description*, *Address*. *Network*, *Kind*, *Protocol* and *Parent* are needed
 * only on a network's first row. *Parent* names what a network hangs off: a row of the same sheet, by its description
 * or tag, or the controller as *A1* (a shorthand for import sheets only; on the drawings the controller is its tag). A
 * sheet that names a controller the project hasn't got adds it, empty; *A2*, a second, isn't taken (R20: one controller
 * to a panel). There's no port column: where the parent has one free port of the right kind it's set, otherwise it's
 * listed, to pick in the app. Baud rates, parity and the like aren't imported, nor sets (E320 settles how). A device is
 * matched by the item: its tag, else, for one with no tag, its description (E290: network equipment always has one).
 * What it would do is worked out by doing it on a copy, so the preview and *Import* never disagree.
 */
import { tagForm } from "./tagform";
import { PROTOCOLS, plantLabel, type Network, type PlantItem, type Project } from "./model";
import { addDesignPlant, setPlantDesign } from "./design";
import { OpError, ethernetGroups, portGroups, updatePlant } from "./ops";
import { addNetwork, kindsFor, portKindsFor, putOnNetwork, updateNetwork } from "./network";
import { addController } from "./controllers";
import { addEquipment, fibreGroup } from "./equipment";
import { addressOf, fieldProblem, networkMembers, protocolFields, setAddress } from "./addresses";
import { isExampleTag, parseCsv } from "./importpoints";
import { toCsv } from "./schedules";

/** The network sheet's columns (v0.9 E340), by their headings; *Notes* is passed over, as any other. */
export const NETWORK_COLS = [
  ["network", "Network"],
  ["kind", "Kind"],
  ["protocol", "Protocol"],
  ["parent", "Parent"],
  ["tag", "Tag"],
  ["description", "Description"],
  ["address", "Address"],
] as const;
type NetCol = (typeof NETWORK_COLS)[number][0];

/** A sheet is a network sheet where it has a *Network* column (v0.9 E340, as drafted): the window takes either. */
export const isNetworkSheet = (headings: string[]): boolean => headings.some((h) => h.trim().toLowerCase() === "network");

/** A row as read: its network (carried down from the row above where it's empty) and the device on it. */
export interface NetRow {
  line: number;
  network: string;
  kind?: "lan" | "bus";
  protocol: string;
  parent: string;
  tag: string;
  description: string;
  address: string;
}

/** A protocol as Ferrule spells it, matched in any case; one it hasn't is kept as typed (*Other*, v0.6 E41). */
const protocolAs = (typed: string): string => PROTOCOLS.find((p) => p.toLowerCase() === typed.trim().toLowerCase()) ?? typed.trim();

/** Read a network sheet: its rows, the lines that can't be taken and why, and how many example rows were skipped. */
export function readNetworkFile(text: string): { rows: NetRow[]; problems: { line: number; text: string }[]; examples: number } {
  const all = parseCsv(text);
  const low = (all[0] ?? []).map((h) => h.trim().toLowerCase());
  const at = Object.fromEntries(NETWORK_COLS.map(([k, h]) => [k, low.indexOf(h.toLowerCase())])) as Record<NetCol, number>;
  if (at.network < 0) throw new OpError("This isn't a network sheet: it has no Network column");
  if (at.tag < 0 && at.description < 0) throw new OpError("A network sheet needs a Tag or a Description column: a row is a device");
  const rows: NetRow[] = [];
  const problems: { line: number; text: string }[] = [];
  let examples = 0;
  let network = "";
  all.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const get = (k: NetCol) => (at[k] < 0 ? "" : (cells[at[k]] ?? "")).trim();
    // The template's examples: a tag starting # is always skipped, and counted.
    if (isExampleTag(get("tag"))) return void examples++;
    network = get("network") || network;
    if (!network) return void problems.push({ line, text: "No network: a network's first row names it" });
    const kindText = get("kind").toLowerCase();
    const kind = kindText === "lan" ? "lan" : kindText === "bus" ? "bus" : undefined;
    if (kindText && !kind) return void problems.push({ line, text: `"${get("kind")}" isn't a kind: LAN or Bus` });
    rows.push({ line, network, ...(kind ? { kind } : {}), protocol: get("protocol") ? protocolAs(get("protocol")) : "", parent: get("parent"), tag: tagForm(get("tag")), description: get("description"), address: get("address") });
  });
  return { rows, problems, examples };
}

/** How a network sheet is taken: what's new, or that and what's there updated (no removing: anything else is the app's). */
export type NetMode = "add" | "update";
export const NET_MODES: { value: NetMode; label: string }[] = [
  { value: "add", label: "Add what's new" },
  { value: "update", label: "Add, and update what's there" },
];

/** What a row, a network or a port comes to. */
export interface NetStep {
  what: "add controller" | "add network" | "add equipment" | "add device" | "put on" | "change" | "port" | "skip" | "can't";
  network?: string;
  device?: string;
  line?: number;
  text: string;
  /** Something to see to: a port to pick in the app, an address the protocol doesn't allow. */
  warn?: string;
}

/** *A1*, *A2*… named as a parent: the controller, by its place among the project's (a shorthand for import sheets only). */
const controllerNo = (parent: string): number | undefined => {
  const m = /^a(\d+)$/i.exec(parent.trim());
  return m ? Number(m[1]) : undefined;
};

/** The groups a port of the network's kind is on, on an item: equipment by its ports, anything else by its pins. */
function groupsFor(it: PlantItem, net: Network): string[] {
  const kinds = portKindsFor(net);
  if (it.equipment) {
    const out: string[] = [];
    for (const p of it.ports ?? []) {
      if (!kinds.includes(p.kind)) continue;
      const g = p.kind === "ethernet" ? "Ethernet" : p.kind === "fibre" ? fibreGroup(p.connector) : p.name;
      if (!out.includes(g)) out.push(g);
    }
    return out;
  }
  return net.kind === "lan" ? ethernetGroups(it) : portGroups(it);
}

/**
 * The free port of the network's kind on what it hangs off (v0.9 E340): one no other network leaves from, and not the
 * one the item is on its own network by. Exactly one, it's the port; none, or several, it's to pick in the app.
 */
function freePort(project: Project, items: PlantItem[], net: Network): { plant: string; group: string } | { why: string } {
  const found: { plant: string; group: string }[] = [];
  for (const it of items) {
    const leaving = new Set((project.networks ?? []).filter((n) => n.id !== net.id && n.port?.plant === it.id).map((n) => n.port!.group));
    let groups = groupsFor(it, net).filter((g) => !leaving.has(g));
    const on = it.network ? project.networks?.find((n) => n.id === it.network) : undefined;
    if (on && on.id !== net.id && portKindsFor(on).some((k) => portKindsFor(net).includes(k))) groups = groups.slice(1);
    for (const g of groups) found.push({ plant: it.id, group: g });
  }
  if (found.length === 1) return found[0]!;
  const kind = net.kind === "lan" ? "Ethernet" : portKindsFor(net)[0] === "mbus" ? "M-Bus" : portKindsFor(net)[0] === "dali" ? "DALI" : "serial";
  return { why: found.length ? `it has ${found.length} free ${kind} ports: ${found.map((f) => f.group).join(", ")}` : `it has no free ${kind} port` };
}

/**
 * Take a network sheet into the project (v0.9 E340), saying what it does step by step: the controller it adds first,
 * each network made, each device made or put on it with its address, and each network's port, set or to pick in the
 * app. The project is changed: give it a copy to see what it would do (`networkPlan`).
 */
export function importNetworks(project: Project, read: ReturnType<typeof readNetworkFile>, mode: NetMode): NetStep[] {
  const steps: NetStep[] = read.problems.map((p) => ({ what: "can't" as const, line: p.line, text: p.text }));
  const first: NetStep[] = [];
  const groups = new Map<string, NetRow[]>();
  for (const r of read.rows) {
    const g = groups.get(r.network);
    if (g) g.push(r);
    else groups.set(r.network, [r]);
  }
  /** What a network's first row names as its parent, lower case. */
  const parentOf = new Map([...groups].map(([n, rows]) => [n, rows[0]!.parent.trim()]));
  const named = new Set([...parentOf.values()].filter((p) => p && controllerNo(p) === undefined).map((p) => p.toLowerCase()));
  const isParentRow = (r: NetRow) => (!!r.description && named.has(r.description.toLowerCase())) || (!!r.tag && named.has(r.tag.toLowerCase()));
  /** Each row's device, as made or found, by its line. */
  const deviceOf = new Map<number, PlantItem>();
  const taken = new Set<string>();
  const say = (it: PlantItem) => it.description || plantLabel(it);
  /** An item the project has, by the item: its tag; else, one with no tag, its description. */
  const findItem = (tag: string, description: string): PlantItem | undefined =>
    (tag ? project.plant.find((p) => !p.module && p.tag === tag) : undefined) ??
    (description ? project.plant.find((p) => !p.module && (!p.tag || !!p.equipment) && (p.description ?? "").toLowerCase() === description.toLowerCase()) : undefined);

  const made: { net: Network; rows: NetRow[]; parent: string; isNew: boolean }[] = [];
  for (const [name, rows] of groups) {
    const head = rows[0]!;
    const n = controllerNo(head.parent);
    // One controller to a panel (R20): a network off a second isn't taken.
    if (n !== undefined && n > 1) {
      for (const r of rows) steps.push({ what: "can't", network: name, line: r.line, text: `${name} hangs off A${n}: there's one controller to a panel, A1` });
      continue;
    }
    let net = (project.networks ?? []).find((x) => x.name === name);
    if (net) {
      const differs = [head.kind && head.kind !== net.kind && (head.kind === "lan" ? "a LAN" : "a bus"), head.protocol && head.protocol !== net.protocol && head.protocol].filter(Boolean);
      if (differs.length) steps.push({ what: "skip", network: name, line: head.line, text: `${name} is ${net.kind === "lan" ? "a LAN" : "a bus"}, ${net.protocol}, in the project: left as it is (the sheet says ${differs.join(", ")})` });
      made.push({ net, rows, parent: head.parent, isNew: false });
      continue;
    }
    // A new network: its kind, or a protocol that runs on one kind only, on its first row.
    const kind = head.kind ?? (head.protocol && kindsFor(head.protocol).length === 1 ? kindsFor(head.protocol)[0] : undefined);
    if (!kind) {
      for (const r of rows) steps.push({ what: "can't", network: name, line: r.line, text: `${name} needs its Kind on its first row: LAN or Bus` });
      continue;
    }
    if (head.protocol && !kindsFor(head.protocol).includes(kind)) {
      for (const r of rows) steps.push({ what: "can't", network: name, line: r.line, text: `${head.protocol} can't be ${kind === "lan" ? "a LAN" : "a bus"}` });
      continue;
    }
    net = addNetwork(project, kind, head.protocol);
    updateNetwork(project, net.id, { name });
    steps.push({ what: "add network", network: name, line: head.line, text: `${kind === "lan" ? "a LAN" : "a bus"}, ${net.protocol}${head.parent ? `, off ${head.parent}` : ""}` });
    made.push({ net, rows, parent: head.parent, isNew: true });
  }

  for (const { net, rows } of made) {
    const field = protocolFields(net.protocol).device.find((f) => f.key !== "name");
    for (const r of rows) {
      if (!r.tag && !r.description) continue;
      const key = r.tag || r.description.toLowerCase();
      if (taken.has(key)) {
        steps.push({ what: "can't", network: net.name, device: r.tag || r.description, line: r.line, text: `${r.tag || r.description} is on a row above: a device is on one network` });
        continue;
      }
      taken.add(key);
      let it = findItem(r.tag, r.description);
      const label = r.tag || r.description;
      if (!it) {
        if (isParentRow(r)) {
          // A row a network hangs off is network equipment: a gateway, its ports set in the app.
          it = addEquipment(project, "gateway");
          if (r.description) updatePlant(project, it.id, { description: r.description });
          if (r.tag) updatePlant(project, it.id, { tag: r.tag });
          steps.push({ what: "add equipment", network: net.name, device: label, line: r.line, text: `a gateway, on ${net.name}` });
        } else {
          it = addDesignPlant(project, "");
          updatePlant(project, it.id, { tag: r.tag, description: r.description });
          setPlantDesign(project, it.id, { connects: "comms" });
          steps.push({ what: "add device", network: net.name, device: label, line: r.line, text: `${[r.tag, r.description].filter(Boolean).join(", ")}, on ${net.name}` });
        }
        putOnNetwork(project, [it.id], net.id);
      } else if (it.network !== net.id) {
        const was = it.network ? project.networks?.find((x) => x.id === it!.network) : undefined;
        if (was && mode === "add") {
          steps.push({ what: "skip", network: net.name, device: label, line: r.line, text: `on ${was.name}: left there` });
          deviceOf.set(r.line, it);
          continue;
        }
        putOnNetwork(project, [it.id], net.id);
        steps.push({ what: "put on", network: net.name, device: label, line: r.line, text: was ? `from ${was.name} to ${net.name}` : `on ${net.name}` });
      } else if (!r.address || !field || addressOf(it, net.id)[field.key] === r.address) {
        steps.push({ what: "skip", network: net.name, device: label, line: r.line, text: "already there" });
        deviceOf.set(r.line, it);
        continue;
      } else if (mode === "add") {
        steps.push({ what: "skip", network: net.name, device: label, line: r.line, text: `already there, its address left as ${addressOf(it, net.id)[field.key] || "none"}` });
        deviceOf.set(r.line, it);
        continue;
      } else steps.push({ what: "change", network: net.name, device: label, line: r.line, text: `${field.label} to ${r.address}` });
      deviceOf.set(r.line, it);
      if (r.address && field) {
        if (net.byOthers) {
          steps.push({ what: "skip", network: net.name, device: label, line: r.line, text: `its address: ${net.name}'s are by others` });
          continue;
        }
        const problem = fieldProblem(field, r.address);
        setAddress(project, it.id, net.id, field.key, r.address);
        const last = steps[steps.length - 1]!;
        // Its field by its name, a word's capital dropped, an acronym's kept: *IP address*, *unit id*.
        if (last.what !== "change") last.text += `, ${/^[A-Z]{2}/.test(field.label) ? field.label : field.label.charAt(0).toLowerCase() + field.label.slice(1)} ${r.address}`;
        if (problem) last.warn = problem;
      }
    }
  }

  // What each network hangs off: the controller (added where there's none), or a device of this sheet or the project.
  for (const { net, parent } of made) {
    if (net.port || !parent) {
      if (!net.port && !parent) steps.push({ what: "port", network: net.name, text: "its port: pick it in the app", warn: "no Parent on its first row" });
      continue;
    }
    let items: PlantItem[] = [];
    let said = parent;
    if (controllerNo(parent) === 1) {
      let c = project.controllers?.[0];
      if (!c) {
        c = addController(project);
        first.push({ what: "add controller", network: net.name, text: `Adds A1, which ${net.name} hangs off: empty, its modules to add in Controller` });
      }
      items = c.slots.map((s) => project.plant.find((p) => p.id === s.module)).filter((p): p is PlantItem => !!p);
      said = "A1";
    } else {
      const row = [...deviceOf].find(([line]) => {
        const r = read.rows.find((x) => x.line === line)!;
        return r.description.toLowerCase() === parent.toLowerCase() || r.tag.toLowerCase() === parent.toLowerCase();
      });
      const it = row?.[1] ?? findItem(tagForm(parent), parent);
      if (!it) {
        steps.push({ what: "port", network: net.name, text: `its port: pick it in the app`, warn: `${parent} isn't on this sheet or in the project` });
        continue;
      }
      items = [it];
      said = say(it);
    }
    const p = freePort(project, items, net);
    if ("why" in p) steps.push({ what: "port", network: net.name, text: `its port on ${said}: pick it in the app`, warn: said === "A1" && !items.length ? "A1 has no modules yet" : p.why });
    else {
      updateNetwork(project, net.id, { port: p });
      steps.push({ what: "port", network: net.name, text: `on ${said}'s ${p.group}` });
    }
  }
  return [...first, ...steps];
}

/** What taking the sheet would do, step by step, worked out on a copy: nothing is changed. */
export function networkPlan(project: Project, read: ReturnType<typeof readNetworkFile>, mode: NetMode): NetStep[] {
  return importNetworks(JSON.parse(JSON.stringify(project)) as Project, read, mode);
}

/** What's done, in a line (*Add 2 networks and 5 devices, set 1 port; 1 port to pick in the app*). */
export function netPlanSummary(plan: NetStep[]): string {
  const n = (w: NetStep["what"]) => plan.filter((s) => s.what === w).length;
  const add = [
    n("add controller") && "the controller",
    n("add network") && `${n("add network")} network${n("add network") === 1 ? "" : "s"}`,
    n("add equipment") + n("add device") && `${n("add equipment") + n("add device")} device${n("add equipment") + n("add device") === 1 ? "" : "s"}`,
  ].filter(Boolean);
  const set = plan.filter((s) => s.what === "port" && !s.warn).length;
  const pick = plan.filter((s) => s.what === "port" && s.warn).length;
  const parts = [add.length && `add ${add.join(", ")}`, n("put on") && `put ${n("put on")} on a network`, n("change") && `change ${n("change")}`, set && `set ${set} port${set === 1 ? "" : "s"}`].filter(Boolean) as string[];
  const s = parts.join(", ");
  const said = s ? s.charAt(0).toUpperCase() + s.slice(1) : "Nothing to change";
  return pick ? `${said}; ${pick} port${pick === 1 ? "" : "s"} to pick in the app` : said;
}

/**
 * *Get the template*'s network sheet (v0.9 E340): its columns and *Notes*, with example rows at its top, their made-up
 * tags starting `#`, so they're always skipped.
 */
export function networksTemplate(): string {
  const cols: [NetCol | "notes", string][] = [...NETWORK_COLS.map(([k, h]) => [k, h] as [NetCol, string]), ["notes", "Notes"]];
  const rows: Record<NetCol | "notes", string>[] = [
    { network: "LAN 1", kind: "LAN", protocol: "BACnet/IP", parent: "A1", tag: "#GW-01", description: "Gateway 1", address: "192.168.1.20", notes: "An example (its tag starts #, so it's skipped). A network's first row names its kind, protocol and parent: A1 is the controller" },
    { network: "LAN 1", kind: "", protocol: "", parent: "", tag: "#PC-01", description: "Supervisor PC", address: "192.168.1.21", notes: "Later rows name only the device: its tag, its description and its address on the network" },
    { network: "Bus 1", kind: "Bus", protocol: "Modbus RTU", parent: "Gateway 1", tag: "#HM-01", description: "Heat meter 1", address: "1", notes: "A bus off a device of this sheet, by its description or tag; its port is set where it has one free, else picked in the app" },
  ];
  return toCsv(rows, cols);
}

/** *Export what's here*'s network sheet (v0.9 E340): each network's devices in the sheet's layout, its first row naming the network. */
export function networksExport(project: Project): string {
  const rows: Record<NetCol, string>[] = [];
  for (const net of project.networks ?? []) {
    const field = protocolFields(net.protocol).device.find((f) => f.key !== "name");
    const owner = net.port ? project.plant.find((p) => p.id === net.port!.plant) : undefined;
    const ci = owner?.module ? (project.controllers ?? []).findIndex((c) => c.slots.some((s) => s.module === owner.id)) : -1;
    const parent = owner ? (owner.module ? `A${ci + 1}` : owner.description || plantLabel(owner)) : "";
    const head = { network: net.name, kind: net.kind === "lan" ? "LAN" : "Bus", protocol: net.protocol, parent };
    const devices = networkMembers(project, net).filter((m) => !m.host);
    if (!devices.length) rows.push({ ...head, tag: "", description: "", address: "" });
    devices.forEach((m, i) => {
      const tag = plantLabel(m.item);
      rows.push({ ...(i ? { network: net.name, kind: "", protocol: "", parent: "" } : head), tag: tag.endsWith("?") ? "" : tag, description: m.item.description, address: field ? (addressOf(m.item, net.id)[field.key] ?? "") : "" });
    });
  }
  return toCsv(rows, NETWORK_COLS.map(([k, h]) => [k, h]) as [NetCol, string][]);
}
