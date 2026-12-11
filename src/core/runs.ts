/**
 * Runs (v0.8 E295): many devices on a network with no plant made for each. A run is in sets, in wiring order; a set
 * is how many of one device, tagged and addressed counting on from its first. Its devices are on its network only:
 * the address table, the diagram, the network schedule and Check's address checks. Never plant (R17), never a Parts
 * row, never on the bill of materials.
 */
import { newId, type Network, type NetRun, type Project, type RunSet } from "./model";
import { OpError, addElement } from "./ops";
import type { Element } from "./model";
import type { Vec } from "./geometry";
import { protocolFields, type AddressField } from "./addresses";

const netOf = (project: Project, netId: string): Network => {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  return net;
};
const runOf = (net: Network, runId: string): NetRun => {
  const r = net.runs?.find((x) => x.id === runId);
  if (!r) throw new OpError("No such run");
  return r;
};
const setOf = (run: NetRun, setId: string): RunSet => {
  const s = run.sets.find((x) => x.id === setId);
  if (!s) throw new OpError("No such set");
  return s;
};

/** Every run in the project, with its network. */
export const allRuns = (project: Project): { net: Network; run: NetRun }[] => (project.networks ?? []).flatMap((net) => (net.runs ?? []).map((run) => ({ net, run })));

/** A tag counted on by n in its last group of digits, keeping its width: VAV-S-009 and 1 is VAV-S-010. */
export function tagAt(from: string, n: number): string {
  const m = /^(.*?)(\d+)(\D*)$/.exec(from);
  if (!m) return n ? `${from}-${n + 1}` : from;
  return `${m[1]}${String(Number(m[2]) + n).padStart(m[2]!.length, "0")}${m[3]}`;
}

/** A value counted on by n: an IP address in its last part, a number, or text in its last group of digits. */
export function addressAt(from: string, n: number): string {
  if (!n) return from;
  const ip = /^(\d+\.\d+\.\d+\.)(\d+)$/.exec(from);
  if (ip) return `${ip[1]}${Number(ip[2]) + n}`;
  return tagAt(from, n);
}

/** The field a set's *First address* counts on: the protocol's own address, the first of its device fields unique on the network. */
export const countedField = (protocol: string): AddressField | undefined => protocolFields(protocol).device.find((f) => f.unique === "network");

/** One device of a run, worked out. */
export interface RunDevice {
  run: NetRun;
  set: RunSet;
  /** Its place in its set, from 0. */
  index: number;
  /** `<set id>#<index>`: how a row is picked and typed over. */
  key: string;
  tag: string;
  description: string;
  /** Its address fields: the counted one from *First address*, the rest as typed. */
  address: Record<string, string>;
  /** The fields typed over on it. */
  typed: string[];
}

/** A network's runs' devices, run by run, set by set, in wiring order. */
export function runDevices(net: Network): RunDevice[] {
  const counted = countedField(net.protocol)?.key;
  const out: RunDevice[] = [];
  for (const run of net.runs ?? [])
    for (const set of run.sets)
      for (let i = 0; i < set.count; i++) {
        const over = set.over?.[String(i)] ?? {};
        const address: Record<string, string> = {};
        if (counted && set.firstAddress) address[counted] = addressAt(set.firstAddress, i * (set.step ?? 1));
        for (const [k, v] of Object.entries(over)) address[k] = v;
        out.push({ run, set, index: i, key: `${set.id}#${i}`, tag: tagAt(set.tagFrom, i), description: set.description ?? "", address, typed: Object.keys(over) });
      }
  return out;
}

/** How many devices a run has. */
export const runCount = (run: NetRun): number => run.sets.reduce((n, s) => n + s.count, 0);

/** A set as one line: *VAV-S-001 to VAV-S-017*. */
export const setTags = (set: RunSet): string => (set.count > 1 ? `${tagAt(set.tagFrom, 0)} to ${tagAt(set.tagFrom, set.count - 1)}` : tagAt(set.tagFrom, 0));

/** A set's addresses as one line, in the counted field: *10 to 26*, or nothing where none is typed. */
export function setAddresses(net: Network, set: RunSet): string {
  if (!set.firstAddress) return "";
  const last = addressAt(set.firstAddress, (set.count - 1) * (set.step ?? 1));
  const f = countedField(net.protocol);
  const p = (v: string) => (f && f.kind === "int" && f.print ? f.print(v) : v);
  return set.count > 1 ? `${p(set.firstAddress)} to ${last}` : p(set.firstAddress);
}

/** A run's addresses as one line: its first set's first to its last set's last, a number with its field's word (*unit 10 to 41*). */
export function runAddresses(net: Network, run: NetRun, worded = false): string {
  const ds = runDevices({ ...net, runs: [run] });
  const f = countedField(net.protocol);
  const vs = f ? ds.map((d) => d.address[f.key]).filter((v): v is string => !!v) : [];
  if (!vs.length) return "";
  const first = worded && f?.kind === "int" && f.print ? f.print(vs[0]!) : vs[0]!;
  return vs.length > 1 ? `${first} to ${vs[vs.length - 1]}` : first;
}

/** Where a run is and what's in it (v0.8 E295): the network it's on, by id, and the run. */
export function findRun(project: Project, runId: string): { net: Network; run: NetRun } | undefined {
  for (const net of project.networks ?? []) {
    const run = net.runs?.find((r) => r.id === runId);
    if (run) return { net, run };
  }
  return undefined;
}

/** A run's block's lines (v0.8 E295): its tags first to last; *Run 1 on Bus 1 · 32 × VAV controller*; its protocol and addresses. */
export function runBlockLines(project: Project, runId: string): string[] {
  const f = findRun(project, runId);
  if (!f) return ["Run (gone)"];
  const { net, run } = f;
  const ds = runDevices({ ...net, runs: [run] });
  const tags = ds.length > 1 ? `${ds[0]!.tag} to ${ds[ds.length - 1]!.tag}` : (ds[0]?.tag ?? "No devices yet");
  const kinds = [...new Set(run.sets.map((s) => s.device))];
  const name = (id: string) => project.devices?.find((d) => d.id === id)?.name ?? "no device";
  const what = kinds.length === 1 ? `${ds.length} × ${name(kinds[0]!)}` : `${ds.length} devices`;
  const addr = runAddresses(net, run, true);
  return [tags, `${run.name} on ${net.name} · ${what}`, [net.protocol, addr].filter(Boolean).join(" · ")];
}

/** A run's block's own settings (v0.8 E295), kept with its run: a LAN's one Ethernet port, RETURN where the leg ends in the panel. */
export function runBlockParams(project: Project, runId: string): { run: string; lan: boolean; ret: boolean } {
  const f = findRun(project, runId);
  return { run: runId, lan: f?.net.kind === "lan", ret: f?.run.returnInPanel === true && f.net.kind !== "lan" };
}

/** Every run's block brought up to its run (v0.8 E295): its terminals follow the network's kind and the run's tick. A wire on one that goes goes with it. */
export function syncRunBlocks(project: Project): void {
  for (const pg of project.pages) {
    for (const el of pg.elements) {
      if (el.symbol !== "run") continue;
      const want = runBlockParams(project, String(el.params.run ?? ""));
      if (el.params.lan === want.lan && el.params.ret === want.ret) continue;
      el.params = { ...el.params, lan: want.lan, ret: want.ret };
      const keep = new Set(runTerminals(want.lan, want.ret));
      pg.segments = pg.segments.filter((sg) => ![sg.from, sg.to].some((r) => r[0] === el.id && !keep.has(r[1])));
    }
  }
}

/** A run's block's terminals by name. */
export function runTerminals(lan: boolean, ret: boolean): string[] {
  const cores = lan ? ["E"] : ["+", "-", "G"];
  return [...cores.map((c) => `O${c}`), ...(ret && !lan ? cores.map((c) => `R${c}`) : [])];
}

/** Which sheets a run's block is on (v0.8 E295), by number: placed once. */
export const runSheets = (project: Project, runId: string): number[] =>
  project.pages.flatMap((pg, i) => (pg.elements.some((e) => e.symbol === "run" && e.params.run === runId) ? [i + 1] : []));

// ---------------------------------------------------------------------------
// Ops

/** *Add run*: a new run on a network, named on from the project's runs (*Run 1*, *Run 2*), with no sets yet. */
export function addRun(project: Project, netId: string): NetRun {
  const net = netOf(project, netId);
  const taken = new Set(allRuns(project).map((r) => r.run.name));
  let n = allRuns(project).length + 1;
  while (taken.has(`Run ${n}`)) n++;
  const run: NetRun = { id: newId("run"), name: `Run ${n}`, sets: [] };
  net.runs = [...(net.runs ?? []), run];
  return run;
}

export function updateRun(project: Project, netId: string, runId: string, patch: { name?: string; returnInPanel?: boolean }): void {
  const run = runOf(netOf(project, netId), runId);
  if (patch.name !== undefined) {
    const v = patch.name.trim();
    if (!v) throw new OpError("A run needs a name");
    run.name = v;
  }
  if (patch.returnInPanel !== undefined) {
    if (patch.returnInPanel) run.returnInPanel = true;
    else delete run.returnInPanel;
    syncRunBlocks(project);
  }
}

/** *Delete run*: its devices go with it; nothing else was made for them. */
export function deleteRun(project: Project, netId: string, runId: string): void {
  const net = netOf(project, netId);
  runOf(net, runId);
  net.runs = (net.runs ?? []).filter((r) => r.id !== runId);
  if (!net.runs.length) delete net.runs;
  // Its block on a sheet (step 2) goes with it.
  for (const pg of project.pages) {
    const gone = new Set(pg.elements.filter((e) => e.symbol === "run" && e.params.run === runId).map((e) => e.id));
    if (!gone.size) continue;
    pg.elements = pg.elements.filter((e) => !gone.has(e.id));
    pg.segments = pg.segments.filter((sg) => !gone.has(sg.from[0]) && !gone.has(sg.to[0]));
  }
}

/** The devices a set can be: the project's that suit plant or anything. */
export const runDeviceChoices = (project: Project) => (project.devices ?? []).filter((d) => d.kind === "plant" || d.kind === "");

/**
 * *Add set*: a set after the run's last, of one device, tagged on from the last set's last tag (or the device's
 * name's first letters), its first address on from the last set's last.
 */
export function addSet(project: Project, netId: string, runId: string, init: Partial<Omit<RunSet, "id">> = {}): RunSet {
  const net = netOf(project, netId);
  const run = runOf(net, runId);
  const device = init.device ?? runDeviceChoices(project)[0]?.id;
  if (!device) throw new OpError("Make a device that suits plant in Devices first");
  const last = run.sets[run.sets.length - 1];
  const tagFrom = init.tagFrom ?? (last ? tagAt(last.tagFrom, last.count) : "D-001");
  const firstAddress = init.firstAddress ?? (last?.firstAddress ? addressAt(last.firstAddress, last.count * (last.step ?? 1)) : undefined);
  const set: RunSet = {
    id: newId("set"),
    device,
    count: Math.max(1, Math.floor(init.count ?? 1)),
    tagFrom,
    ...(firstAddress ? { firstAddress } : {}),
    ...(init.step && init.step !== 1 ? { step: init.step } : {}),
    ...(init.description ? { description: init.description } : {}),
  };
  run.sets.push(set);
  return set;
}

export function updateSet(project: Project, netId: string, runId: string, setId: string, patch: Partial<Pick<RunSet, "device" | "count" | "tagFrom" | "firstAddress" | "step" | "description">>): void {
  const set = setOf(runOf(netOf(project, netId), runId), setId);
  if (patch.device !== undefined) {
    if (!project.devices?.some((d) => d.id === patch.device)) throw new OpError("No such device");
    set.device = patch.device;
  }
  if (patch.count !== undefined) {
    const n = Math.floor(patch.count);
    if (!(n >= 1)) throw new OpError("A set has at least one");
    set.count = n;
    if (set.over) {
      for (const k of Object.keys(set.over)) if (Number(k) >= n) delete set.over[k];
      if (!Object.keys(set.over).length) delete set.over;
    }
  }
  if (patch.tagFrom !== undefined) {
    const v = patch.tagFrom.trim();
    if (!v) throw new OpError("A set needs its first tag");
    set.tagFrom = v;
  }
  if (patch.firstAddress !== undefined) {
    const v = patch.firstAddress.trim();
    if (v) set.firstAddress = v;
    else delete set.firstAddress;
  }
  if (patch.step !== undefined) {
    const n = Math.floor(patch.step);
    if (!(n >= 1)) throw new OpError("A step is 1 or more");
    if (n === 1) delete set.step;
    else set.step = n;
  }
  if (patch.description !== undefined) {
    const v = patch.description.trim();
    if (v) set.description = v;
    else delete set.description;
  }
}

/** A set moved to another place in its run (a drag): wiring order. Nothing typed on it moves. */
export function moveSet(project: Project, netId: string, runId: string, setId: string, to: number): void {
  const run = runOf(netOf(project, netId), runId);
  const from = run.sets.findIndex((s) => s.id === setId);
  if (from < 0) throw new OpError("No such set");
  const [s] = run.sets.splice(from, 1);
  run.sets.splice(Math.max(0, Math.min(run.sets.length, to)), 0, s!);
}

export function removeSet(project: Project, netId: string, runId: string, setId: string): void {
  const run = runOf(netOf(project, netId), runId);
  setOf(run, setId);
  run.sets = run.sets.filter((s) => s.id !== setId);
}

/** Type over one device of a set (its key `<set id>#<index>`): one of its address fields or its name. Empty clears it. */
export function setRunAddress(project: Project, netId: string, key: string, field: string, value: string): void {
  const net = netOf(project, netId);
  if (!protocolFields(net.protocol).device.some((f) => f.key === field)) throw new OpError(`${net.protocol || "This protocol"} has no "${field}"`);
  const [setId, idx] = key.split("#");
  const set = (net.runs ?? []).flatMap((r) => r.sets).find((s) => s.id === setId);
  if (!set || !/^\d+$/.test(idx ?? "") || Number(idx) >= set.count) throw new OpError("No such device in a run");
  const v = value.trim();
  const over = { ...(set.over ?? {}) };
  const mine = { ...(over[idx!] ?? {}) };
  // The counted field typed back to what it counts to isn't typed over.
  const counted = countedField(net.protocol)?.key;
  const worked = field === counted && set.firstAddress ? addressAt(set.firstAddress, Number(idx) * (set.step ?? 1)) : undefined;
  if (v && v !== worked) mine[field] = v;
  else delete mine[field];
  if (Object.keys(mine).length) over[idx!] = mine;
  else delete over[idx!];
  if (Object.keys(over).length) set.over = over;
  else delete set.over;
}

/** Place a run's block on a schematic sheet (v0.8 E295): once, from To draw. */
export function placeRunBlock(project: Project, pageId: string, runId: string, at: Vec): Element {
  const f = findRun(project, runId);
  if (!f) throw new OpError("No such run");
  const where = runSheets(project, runId);
  if (where.length) throw new OpError(`${f.run.name} is drawn already, on sheet ${where[0]}`);
  const page = project.pages.find((p) => p.id === pageId);
  if (!page || page.ga || page.spare) throw new OpError("A run's block goes on a schematic sheet");
  return addElement(project, pageId, "run", at, { params: runBlockParams(project, runId) });
}
