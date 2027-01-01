/**
 * For tests: a control circuit's CCT and 0V busbars, each on its own
 * distribution, as most simulation tests need, fed by an Incoming supply of
 * their own off the sheet's edge (v0.8 E55: only a drawn source feeds
 * anything). `bare` leaves the supply out.
 */
import { all, any, asks, holds, isNow, logicOf, outNow, type Logic, type Out, type Term } from "./logic";
import { speaker } from "./logicsaid";
import { termKey } from "./logicsteady";
import { type Distribution, type Element, type PinRole, type PlantItem, type Project, newProject } from "./model";
import { addElement, addPlant, addSupply, addSwitchedLine, connect, conductorsOf, placePlantView, updateDistribution } from "./ops";
import { circuitOf, initialState, settle, type SimState } from "./sim";
import { localGeometry, terminalNames } from "./symbols";

/** A 24 V DC Controls supply, its +V named CCT and its 0V 0V, made once. */
function controls(project: Project): { cct: Distribution; ov: Distribution } {
  const s = project.supplies.find((x) => x.name === "Controls") ?? addSupply(project, { name: "Controls", voltage: 24, system: "dc", conductors: [{ name: "CCT" }, { name: "0V" }] });
  const [cct, ov] = conductorsOf(project, s.id);
  return { cct: cct!, ov: ov! };
}

export function controlBusbars(project: Project, pageId: string, top = 10, bottom = 80, length = 140, bare = false): { cct: Element; ov: Element } {
  const d = controls(project);
  const cct = addElement(project, pageId, "rail", [0, top], { params: { dist: d.cct.id, length } });
  const ov = addElement(project, pageId, "rail", [0, bottom], { params: { dist: d.ov.id, length } });
  if (!bare) {
    const supply = project.supplies.find((x) => x.name === "Controls")!;
    const inc = addElement(project, pageId, "supply", [length + 4, Math.round((top + bottom) / 2)], { params: { supply: supply.id } });
    const [plus, zero] = terminalNames(inc);
    connect(project, pageId, [inc.id, plus!], [cct.id, String(length)]);
    connect(project, pageId, [inc.id, zero!], [ov.id, String(length)]);
  }
  return { cct, ov };
}

/**
 * For tests: a supply with one conductor of interest, named as given (v0.6
 * E29): a line, neutral, +V or 0V of its own supply, as the tests made a
 * distribution of that kind.
 */
export function conductor(project: Project, name: string, kind: "line" | "neutral" | "dc+" | "dc0", opts: { voltage?: number; colour?: string } = {}): Distribution {
  const system = kind === "line" || kind === "neutral" ? "1ph" : "dc";
  const s = addSupply(project, { name: `${name} supply`, voltage: opts.voltage ?? (system === "dc" ? 24 : 230), system });
  const d = conductorsOf(project, s.id).find((x) => x.role === kind)!;
  updateDistribution(project, d.id, { name, ...(opts.colour ? { colour: opts.colour } : {}) });
  return d;
}

/**
 * For tests written before v0.6 E27: give each point with no roles the roles
 * the simulator used to guess from its pins (C, COM, NO, NC by name, else in
 * order). In Ferrule itself roles are set by hand and nothing is guessed;
 * this only spares the older tests from setting each one.
 */
export function rolesAsGuessed(project: Project): Project {
  for (const item of project.plant) {
    for (const q of item.points ?? []) {
      if (q.roles || !q.pins.length) continue;
      const name = (t: string) => (item.pins?.[t]?.id ?? t.split(".").pop()!).toUpperCase();
      const byName = (...n: string[]) => q.pins.find((t) => n.includes(name(t)));
      const roles: Record<string, PinRole> = {};
      if (q.form === "contact") {
        const c = byName("C", "COM");
        const no = byName("NO");
        const nc = byName("NC");
        if (c || no || nc) {
          const cc = c ?? q.pins.find((t) => t !== no && t !== nc);
          if (cc) roles[cc] = "common";
          if (no) roles[no] = "no";
          if (nc) roles[nc] = "nc";
        } else {
          (["common", "no", "nc"] as PinRole[]).forEach((r, i) => q.pins[i] && (roles[q.pins[i]!] = r));
        }
      } else if (q.form === "dry-in") (["input", "common"] as PinRole[]).forEach((r, i) => q.pins[i] && (roles[q.pins[i]!] = r));
      else if (q.form === "supply-in" || q.form === "supply-out" || q.form === "supply-io") {
        const dc = q.pins.some((t) => /^\+|^-|0V|\+V/.test(name(t)));
        (dc ? (["+v", "0v"] as PinRole[]) : (["line", "neutral"] as PinRole[])).forEach((r, i) => q.pins[i] && (roles[q.pins[i]!] = r));
      } else if (q.form !== "comms" && q.form !== "none") (["signal", "return"] as PinRole[]).forEach((r, i) => q.pins[i] && (roles[q.pins[i]!] = r));
      if (Object.keys(roles).length) q.roles = roles;
    }
  }
  return project;
}

/**
 * For tests: a motor as it's been since v0.9 E216, plant with the *Motor* mark, its power input three Lines (U V W) or
 * one and a Neutral (L N), drawn with `at` its middle terminal. The item, its view and its power input's ref.
 */
export function motorPlant(project: Project, pageId: string, at: [number, number], opts: { phases?: 1 | 3; description?: string; device?: string } = {}): { item: PlantItem; view: Element; ref: string } {
  const one = opts.phases === 1;
  const pins = one ? ["L", "N"] : ["U", "V", "W"];
  const roles: Record<string, PinRole> = one ? { L: "line", N: "neutral" } : { U: "line", V: "line", W: "line" };
  const item = addPlant(project, "", opts.description ?? "Motor", pins, { prefix: "M", points: [{ name: "Power", form: "supply-in", pins, roles }] });
  item.mark = "motor";
  if (opts.device) item.device = opts.device;
  return { item, view: placePlantView(project, pageId, item.id, [at[0] - 3, at[1]]), ref: `plant:${item.id}:Power` };
}

/** For tests: something with a top and a foot, its two ends' names. */
export const topToFoot = (el: Element): [string, string] => { const [a, b] = [...localGeometry(el, "").terminals].sort((x, y) => x.at[1] - y.at[1]); return [a!.name, b!.name]; };

/** For tests (v0.9 E862): 24 V and 0 V rails, and a second rail, *FCCT*, made from the first by whatever `by` puts between them. */
export function logicPanel() {
  const p = newProject("t");
  const pg = p.pages[0]!;
  const w = (a: [string, string], b: [string, string]) => connect(p, pg.id, a, b);
  const { cct, ov } = controlBusbars(p, pg.id, 6, 80, 140);
  const fcct = addSwitchedLine(p, String(cct.params.dist), { name: "FCCT" });
  const rail = addElement(p, pg.id, "rail", [6, 20], { params: { dist: fcct.id, length: 120 } });
  const put = (symbol: string, x: number, y: number, more: Parameters<typeof addElement>[4] = {}) => addElement(p, pg.id, symbol, [x, y], more);
  /** Between two places, each thing wired to the next. */
  const chain = (from: [string, string], els: readonly Element[], to: [string, string]) => {
    let at = from;
    for (const e of els) (w(at, [e.id, topToFoot(e)[0]]), (at = [e.id, topToFoot(e)[1]]));
    w(at, to);
  };
  const line = (e: Element | string) => logicOf(p).lines.find((l) => l.id === (typeof e === "string" ? e : e.id));
  const said = (e: Element | string) => { const l = line(e); return l && speaker(p, logicOf(p)).say(l.when); };
  return { p, pg, w, put, chain, line, said, cct, ov, rail, fcct };
}

/** For tests (v0.9 E862): every line of a project's logic asked against what its thing does in Simulate, each switch, button, plant's output and channel put at random: how many were asked, and which weren't so. */
export function asSimulated(p: Project, states: number): { asked: number; wrong: string[] } {
  const logic = logicOf(p);
  const c = circuitOf(p);
  const s0 = initialState(c);
  const els = new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const byId = new Map(logic.lines.map((l) => [l.id, l]));
  const wrong = new Set<string>();
  let asked = 0;
  for (let i = 0; i < states; i++) {
    const start: SimState = { ...s0, inputs: { ...s0.inputs } };
    for (const x of c.inputs) {
      // Breakers, fuses and knife terminals are taken as made.
      const e = els.get(x.el);
      if (e && ["isolator", "fuse", "terminal"].includes(e.symbol)) continue;
      start.inputs[x.el] = x.positions ? Math.floor(rnd() * x.positions.length) : rnd() < 0.5 ? 1 : 0;
    }
    const s = settle(c, start);
    if (s.short || s.unstable) continue;
    // A rail as its own line has it, so the line's held too.
    const railOn = (ref: string, seen: readonly string[] = []): boolean => {
      const l = byId.get(ref);
      return !l || (!seen.includes(ref) && holds(l.when, (t) => (t.kind === "rail" ? railOn(t.ref, [...seen, ref]) === t.on : isNow(c, s, t))));
    };
    const is = (t: Term) => (t.kind === "rail" ? railOn(t.ref) === t.on : isNow(c, s, t));
    const does = (o: Out) => (o.kind === "lamp" ? !!s.lamps[o.ref] : !!s.energised[o.ref]);
    const ask = (o: Out, when: Logic, want = true) => {
      asked++;
      if ((holds(when, is) === want || !!(o.test && holds(o.test, is))) !== does(o)) wrong.add(`${o.kind} ${o.ref}`);
    };
    for (const l of logic.lines) {
      if (l.out.kind !== "rail") ask(l.out, l.when);
      else if (++asked && (railOn(l.id) || !!(l.other && holds(l.other, is))) !== outNow(logic, s, l.out)) wrong.add(`rail ${p.distributions.find((d) => d.id === l.id)?.name}`);
      for (const w of l.works) ask(w.out, { op: "is", kind: l.out.kind === "rail" ? "rail" : l.out.kind === "timer" ? "timer" : "relay", ref: l.out.ref, on: true, by: [] }, w.on);
    }
    for (const t of logic.through) for (const w of t.effects) ask(w.out, t.cause, w.on);
    for (const o of logic.never) ask(o, { op: "never" });
  }
  return { asked, wrong: [...wrong] };
}

/** For tests (v0.9 E864): logic made at random over four contacts, a three-way switch and some relays, none asking what makes itself. */
export function logicAtRandom(seed: number) {
  let n = seed * 7919 + 17;
  const rnd = () => (n = (n * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = <T>(l: readonly T[]): T => l[Math.floor(rnd() * l.length)]!;
  const term = (relays: readonly string[]): Term => {
    const r = rnd();
    if (r < 0.15) return { op: "is", kind: "switch", ref: "S", on: true, at: rnd() < 0.5 ? [Math.floor(rnd() * 3)] : [0, 2], by: [] };
    if (relays.length && r < 0.55) return { op: "is", kind: "relay", ref: pick(relays), on: rnd() < 0.5, by: [] };
    return { op: "is", kind: "input", ref: pick(["a", "b", "c", "d"]), on: rnd() < 0.6, by: [] };
  };
  const logic = (relays: readonly string[], deep = 2): Logic => {
    if (!deep || rnd() < 0.3) return term(relays);
    const of = Array.from({ length: 2 + Math.floor(rnd() * 2) }, () => logic(relays, deep - 1));
    return rnd() < 0.5 ? all(of) : any(of, () => 3);
  };
  return { logic, rnd, pick };
}
/** For tests: every way the contacts, the switch and the relays some logic comes down to can be, each relay with a line of its own as that has it. */
export function everyState(lines: ReadonlyMap<string, Logic>, asked: readonly Logic[]): ((t: Term) => boolean)[] {
  const out: ((t: Term) => boolean)[] = [];
  const relays: string[] = [];
  for (const todo = asked.flatMap(asks); todo.length; ) {
    const t = todo.pop()!;
    if (t.kind !== "relay" || relays.includes(t.ref)) continue;
    relays.push(t.ref);
    todo.push(...asks(lines.get(termKey(t)) ?? { op: "always" }));
  }
  const names = ["a", "b", "c", "d", ...relays];
  for (let i = 0; i < 3 << names.length; i++) {
    const s = i % 3;
    const bits = Math.floor(i / 3);
    const is = (t: Term) => (t.kind === "switch" ? t.at!.includes(s) : ((bits >> names.indexOf(t.ref)) & 1) === (t.on ? 1 : 0));
    if (relays.every((r) => { const w = lines.get(termKey({ kind: "relay", ref: r })); return !w || holds(w, is) === is({ op: "is", kind: "relay", ref: r, on: true, by: [] }); })) out.push(is);
  }
  return out;
}
