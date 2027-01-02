/**
 * Panels drawn to order, for the bench of what works what (v0.9 E927): a controller's outputs or inputs, relays, switches and
 * plant, each wired as it's asked for with Ferrule's own operations, so what's judged is a drawing like any other.
 */
import { addController, addModule } from "../../core/controllers";
import type { Element, IoPoint, Page, PinRole, PlantItem, PointForm, Project } from "../../core/model";
import { addElement, addPage, addPlant, addSupply, addSwitchedLine, conductorsOf, connect, linkContact, placePlantView, wire } from "../../core/ops";
import { newProject } from "../../core/model";
import { pointRef } from "../../core/points";
import { terminalNames } from "../../core/symbols";
import { topToFoot } from "../../core/testing";

/**
 * Wiring as it's asked for, from one side to the other: one thing; several in line; several side by side; some of it carried to
 * another sheet and back; or one changeover contact between two ways. One thing is written by what it is:
 *
 *  - `K:K1`, `N:K1`: a contact of relay K1, made with it in, or broken;
 *  - `DO:1`, `DN:1`: the first output's contact (or the voltage it gives), or its normally closed one;
 *  - `AO:1`, `S:one`: an output's signal, a sensor's;
 *  - `F:flow`, `G:flow`: a plant's contact, made with it on, or broken; `P:flow`, the voltage one gives while it's on;
 *  - `ES`, `PB:reset`: a stop button, a push button; `SEL:1`: the selector in a position; `OL`: an overload's contact;
 *  - `FUSE`, `MCB`, `T`, `TF`, `TK`, `THRU`: a fuse, a breaker's pole, a terminal, a fused and a knife one, a plant it goes through.
 */
export type Net = string | { line: Net[] } | { beside: Net[] } | { far: Net } | { co: string; yes: Net; no: Net };
type Maybe = Net | undefined | false;
export const inLine = (...of: Maybe[]): Net => ({ line: of.filter((x): x is Net => x !== undefined && x !== false) });
export const beside = (...of: Net[]): Net => ({ beside: of });
/** What a net's made of, a step down. */
export const partsOf = (n: Net): Net[] => (typeof n === "string" ? [] : "far" in n ? [n.far] : "co" in n ? [n.yes, n.no] : "line" in n ? n.line : n.beside);
/** Each single thing in a net. */
export const leavesOf = (n: Net): string[] => (typeof n === "string" ? [n] : partsOf(n).flatMap(leavesOf));

export type Ref = [string, string];
/** How an output switches: a contact of its own, one that changes over, one on a common it shares, a voltage it gives, or a universal channel used as either of those. */
export type OutputKind = "contact" | "changeover" | "shared" | "volts" | "universal" | "universal volts";
const UNIVERSAL: Parameters<typeof addModule>[2] = { type: "uio", channels: 4, pattern: { ids: "U C", group: "DO#", form: "analogue-in", shared: "C", shareBy: 4, roles: { U: "signal", C: "return" } } };

const OUTPUTS: Record<OutputKind, Parameters<typeof addModule>[2]> = {
  contact: { type: "do", channels: 4, pattern: { ids: "C NO", group: "DO#", form: "contact", roles: { C: "common", NO: "no" }, outType: "relay", maxA: 2 } },
  changeover: { type: "do", channels: 4, pattern: { ids: "C NO NC", group: "DO#", form: "contact", roles: { C: "common", NO: "no", NC: "nc" }, outType: "relay", maxA: 2 } },
  shared: { type: "do", channels: 4, pattern: { ids: "NO C", group: "DO#", form: "contact", shared: "C", shareBy: 4, roles: { C: "common", NO: "no" }, outType: "relay", maxA: 2 } },
  volts: { type: "do", channels: 4, pattern: { ids: "OUT C", group: "DO#", form: "powered-out", shared: "C", shareBy: 4, roles: { OUT: "signal", C: "return" }, outType: "transistor" } },
  universal: UNIVERSAL,
  "universal volts": UNIVERSAL,
};

/** What else may be on a panel, still to do: never any matter of the point that's being asked about. */
export const BESIDE = ["a spare terminal off the rail", "a fuse with nothing on it", "an arrow that goes nowhere", "a plant wired on one side", "a plant that says nothing", "a relay with nothing on it", "a relay that works nothing", "a contact on no relay", "a contact with nothing on it", "a contact wired on one side"] as const;

export class Panel {
  readonly project: Project = newProject("bench");
  readonly pages: Page[] = [this.project.pages[0]!];
  /** What works each relay, by its name, as it was asked for; each plant's drive that a contact of its own follows; and *RAIL*, what switches the rail made from the supply's. */
  readonly nets = new Map<string, Net>();
  /** What a plant's contact follows, by the plant's name, as a net of its own. */
  readonly follows = new Map<string, Net>();
  /** Which of those come off the switched rail. */
  readonly offRail = new Set<string>();
  readonly coils = new Map<string, Element>();
  readonly timers = new Set<string>();
  /** Plant by its name in the nets. */
  readonly plant = new Map<string, PlantItem>();
  readonly parts = new Map<string, Element>();
  readonly outputs: PlantItem;
  signals?: PlantItem;
  readonly controller: string;
  private readonly sheetOf = new Map<string, string>();
  private readonly spots = new Map<string, number>();
  private readonly views = new Map<string, Element>();
  private readonly rails = new Map<string, { live: Element; back: Element }>();
  private readonly wired = new Set<string>();
  private readonly flips = new Map<string, boolean>();
  private outputViews: Element[] = [];
  private signalView?: Element;
  private switched?: Element;
  private lastReturn?: Ref;
  private here: string = this.pages[0]!.id;
  private tap = 4;
  private ends = 0;

  /** `flip`: whether something's wired the other way round, asked each time there's a choice. `chain`: each relay's return wired to the last one's, not to the rail. */
  constructor(
    readonly kind: OutputKind,
    private readonly flip: () => boolean = () => false,
    private readonly chain = false,
  ) {
    this.rails.set(this.here, this.railsOn(this.here, this.supply("Controls", "dc", 24)));
    this.controller = addController(this.project, "C").id;
    this.outputs = addModule(this.project, this.controller, OUTPUTS[kind]);
    if (OUTPUTS[kind] === UNIVERSAL) {
      this.project.devices = [{ id: "uio", name: "UIO", kind: "module", channelCaps: { all: { di: true, do: true, ai: ["Voltage"], ao: ["Voltage"], loop: false } } } as never];
      this.outputs.device = "uio";
    }
    this.outputViews = [this.see(placePlantView(this.project, this.here, this.outputs.id, [60, 74]))];
    if (this.fromCommon) this.join([this.outputViews[0]!.id, this.pin(1, "back")], kind === "shared" || kind === "universal" ? this.live() : this.back());
  }

  /** Whether an output's line starts at the module, whatever's before it: it gives its own voltage, or it's on a common that's live. */
  get fromCommon(): boolean {
    return this.kind !== "contact" && this.kind !== "changeover";
  }

  // --- Sheets, rails and wires ------------------------------------------------------------------------------------
  private supply(name: string, system: "dc" | "1ph", voltage: number): string {
    return (this.project.supplies.find((s) => s.name === name) ?? addSupply(this.project, { name, voltage, system })).id;
  }
  /** A supply's two rails on a sheet, across its top and its foot, and its cable in the first time. */
  private railsOn(page: string, supply: string, at: [number, number] = [2, 88]): { live: Element; back: Element } {
    const [a, b] = conductorsOf(this.project, supply);
    const rail = (dist: string, y: number) => this.see(addElement(this.project, page, "rail", [0, y], { params: { dist, length: 146 } }), page);
    const rails = { live: rail(a!.id, at[0]), back: rail(b!.id, at[1]) };
    if (!this.project.pages.some((pg) => pg.elements.some((e) => e.symbol === "supply" && e.params.supply === supply))) {
      const cable = this.see(addElement(this.project, page, "supply", [150, 45 + this.rails.size * 8], { params: { supply } }), page);
      const [plus, zero] = terminalNames(cable);
      connect(this.project, page, [cable.id, plus!], [rails.live.id, "146"]);
      connect(this.project, page, [cable.id, zero!], [rails.back.id, "146"]);
    }
    return rails;
  }
  private see<T extends Element>(e: T, page = this.here): T {
    this.sheetOf.set(e.id, page);
    return e;
  }
  /** Something done on another sheet. */
  private on<T>(page: string, fn: () => T): T {
    const was = this.here;
    this.here = page;
    try {
      return fn();
    } finally {
      this.here = was;
    }
  }
  /** The second sheet, its rails the first's supply's. */
  private far(): string {
    if (this.pages.length < 2) {
      const page = addPage(this.project, "Two");
      this.pages.push(page);
      this.rails.set(page.id, this.railsOn(page.id, this.supply("Controls", "dc", 24)));
    }
    return this.pages[1]!.id;
  }
  /** The next place on the sheet. */
  private spot(): [number, number] {
    const i = this.spots.get(this.here) ?? 0;
    this.spots.set(this.here, i + 1);
    return [8 + (i % 13) * 10, 12 + Math.floor(i / 13) * 12];
  }
  put(symbol: string, more: Parameters<typeof addElement>[4] = {}): Element {
    return this.see(addElement(this.project, this.here, symbol, this.spot(), more));
  }
  /** A wire between two terminals; where they're on two sheets, by a pair of link arrows. */
  join(a: Ref, b: Ref): void {
    const [pa, pb] = [this.sheetOf.get(a[0])!, this.sheetOf.get(b[0])!];
    if (pa === pb) return void connect(this.project, pa, a, b);
    const x = 4 + (this.ends++ % 30) * 4;
    const first = wire(this.project, pa, { terminal: a }, { free: [x, 80] });
    wire(this.project, pb, { free: [x, 84], linkTo: first.to[0] }, { terminal: b });
  }
  private next(): string {
    return String((this.tap += 2) % 138);
  }
  /** Somewhere on the live rail: on this sheet's own, or the switched one where there is one and the thing's on the first sheet. */
  live(switchedToo = true): Ref {
    return [(switchedToo && this.switched && this.here === this.pages[0]!.id ? this.switched : this.rails.get(this.here)!.live).id, String(Number(this.next()) % 118)];
  }
  back(): Ref {
    return [this.rails.get(this.here)!.back.id, this.next()];
  }
  /** Another supply's two rails on the first sheet, 230 V: what a plant's fed from as often as not. */
  mains(): { live: Ref; back: Ref } {
    const r = this.rails.get("mains") ?? this.railsOn(this.here, this.supply("Mains", "1ph", 230), [5, 91]);
    this.rails.set("mains", r);
    return { live: [r.live.id, this.next()], back: [r.back.id, this.next()] };
  }
  /** A rail made from the supply's through something: this sheet's relays, and what's fed from `live`, come off it. */
  switchRail(net: Net): void {
    const from = this.rails.get(this.here)!.live;
    const made = addSwitchedLine(this.project, String(from.params.dist), { name: "FCCT" });
    this.switched = this.see(addElement(this.project, this.here, "rail", [0, 7], { params: { dist: made.id, length: 120 } }));
    this.nets.set("RAIL", net);
    this.join(this.run(net, [from.id, "3"]), [this.switched.id, "2"]);
  }
  /** Whether what's wired on the first sheet comes off a switched rail. */
  get railed(): boolean {
    return !!this.switched;
  }

  // --- Plant ------------------------------------------------------------------------------------------------------
  /** A plant of one point, or more, and its view on this sheet. */
  add(name: string, points: { name: string; form: PointForm; roles: Record<string, PinRole>; signal?: string }[], prefix = "S"): PlantItem {
    const pins = [...new Set(points.flatMap((q) => Object.keys(q.roles)))];
    const item = addPlant(this.project, "", name, pins, { prefix, points: points.map((q): IoPoint => ({ name: q.name, form: q.form, pins: Object.keys(q.roles), roles: q.roles, ...(q.signal ? { signal: q.signal } : {}) })) });
    this.plant.set(name, item);
    return item;
  }
  view(item: PlantItem, at?: [number, number]): Element {
    const had = this.views.get(item.id);
    if (had) return had;
    const v = this.see(placePlantView(this.project, this.here, item.id, at ?? this.spot()));
    this.views.set(item.id, v);
    return v;
  }
  /** A plant's contact: normally open or closed by how it's first asked for. */
  private contact(name: string, nc: boolean): PlantItem {
    return this.plant.get(name) ?? this.add(name, [{ name: "State", form: "contact", roles: { "1": "common", "2": nc ? "nc" : "no" } }]);
  }
  /** A damper, or the like: a contact that follows its own drive, and what's wired to that. */
  driven(name: string, net: Net): void {
    const item = this.add(name, [
      { name: "State", form: "contact", roles: { "1": "common", "2": "no" } },
      { name: "Drive", form: "powered-in", roles: { "3": "signal", "4": "return" }, signal: "24 V DC" },
    ]);
    item.points![0]!.follows = [{ ref: pointRef(item.id, "Drive"), on: true }];
    this.nets.set(`${name}'s drive`, net);
    this.follows.set(name, `IS:K:${name}'s drive`);
  }

  // --- The module's ------------------------------------------------------------------------------------------------
  private pin(n: number, which: "sig" | "back" | "nc", module = this.outputs): string {
    const q = module.points![n - 1]!;
    const want: PinRole[] = which === "sig" ? ["no", "signal", "input"] : which === "nc" ? ["nc"] : ["common", "return"];
    return q.pins.find((t) => want.includes(q.roles![t]!))!;
  }
  /** Each output after the nth on a view of its own, on the other sheet. */
  splitOutputs(n: number): void {
    const first = this.outputViews[0]!;
    const pins = (from: number, to: number) => [...new Set(this.outputs.points!.slice(from, to).flatMap((q) => q.pins))];
    const shows = [pins(0, n), pins(n, 4).filter((t) => !pins(0, n).includes(t))];
    first.params.show = shows[0]!.join(",");
    this.on(this.far(), () => {
      const v = this.see(placePlantView(this.project, this.here, this.outputs.id, [60, 74]));
      v.params.show = shows[1]!.join(",");
      this.outputViews.push(v);
    });
  }
  private outputAt(pin: string): Ref {
    return [this.outputViews.find((v) => String(v.params.show).split(",").includes(pin))!.id, pin];
  }
  /** The module the signals go to, or come from: inputs, analogue inputs or analogue outputs. */
  addSignals(type: "di" | "ai" | "ao" | "uio", pattern: NonNullable<Parameters<typeof addModule>[2]["pattern"]>): PlantItem {
    this.signals = addModule(this.project, this.controller, { type, channels: 4, pattern });
    this.signalView = this.see(placePlantView(this.project, this.here, this.signals.id, [20, 74]));
    return this.signals;
  }
  signalAt(n: number, which: "sig" | "back"): Ref {
    return [this.signalView!.id, this.pin(n, which, this.signals!)];
  }

  // --- Relays ------------------------------------------------------------------------------------------------------
  /** A relay by its name and what works it, made once: wired when they're all there, as one can have another's contact in its line. */
  relay(name: string, net: Net, timer?: "on" | "off"): void {
    if (this.coils.has(name)) return;
    this.coils.set(name, this.put("coil", timer ? { params: { type: "timer", time: "5s", mode: timer } } : {}));
    if (timer) this.timers.add(name);
    this.nets.set(name, net);
  }
  /** Every relay and drive that isn't wired yet, between the rails, through what works it. */
  wireRelays(): void {
    const first = this.pages[0]!.id;
    for (const [name, net] of [...this.nets]) {
      if (name === "RAIL" || this.wired.has(name)) continue;
      this.wired.add(name);
      const k = this.coils.get(name);
      const item = k ? undefined : this.plant.get(name.slice(0, -"'s drive".length))!;
      const [a, b]: [Ref, Ref] = k ? [[k.id, "A1"], [k.id, "A2"]] : [[this.view(item!).id, "3"], [this.view(item!).id, "4"]];
      this.on(this.sheetOf.get(a[0])!, () => {
        if (this.switched && this.here === first) this.offRail.add(name);
        this.join(this.run(net, this.live()), a);
        const to = this.chain && k && this.lastReturn && this.sheetOf.get(this.lastReturn[0]) === this.here ? this.lastReturn : this.back();
        this.join(b, to);
        if (k) this.lastReturn = b;
      });
    }
  }
  private contactOf(name: string, kind: "no" | "nc" | "co"): Element {
    const e = this.put("contact", { params: { contact: kind } });
    linkContact(this.project, e.id, this.coils.get(name)!.id);
    return e;
  }

  // --- A net, wired from one place on ------------------------------------------------------------------------------
  /** Which way round one of a thing's contacts is wired: the same wherever it's in the line, as it has the one. */
  private turned(leaf: string): boolean {
    if (!this.flips.has(leaf)) this.flips.set(leaf, this.flip());
    return this.flips.get(leaf)!;
  }
  private leaf(x: string, from: Ref): Ref {
    const cut = x.indexOf(":");
    const [kind, name] = cut < 0 ? [x, ""] : [x.slice(0, cut), x.slice(cut + 1)];
    /** In line by its two ends, the first wired to what's before it. */
    const through = (id: string, [a, b]: [string, string], turn = false): Ref => {
      this.join(from, [id, turn ? b : a]);
      return [id, turn ? a : b];
    };
    const part = (symbol: string, params: Element["params"], ends?: [string, string], label?: string): Ref => {
      const e = this.put(symbol, { params, ...(label ? { label } : {}) });
      this.parts.set(x, e);
      return through(e.id, ends ?? topToFoot(e));
    };
    switch (kind) {
      case "K":
      case "N": {
        const e = this.contactOf(name, kind === "N" ? "nc" : "no");
        return through(e.id, topToFoot(e), this.flip());
      }
      case "DO": {
        const sig = this.outputAt(this.pin(Number(name), "sig"));
        if (this.fromCommon) return sig;
        const com = this.outputAt(this.pin(Number(name), "back"));
        const turn = this.kind === "contact" && this.turned(x);
        this.join(from, turn ? sig : com);
        return turn ? com : sig;
      }
      case "DN":
        this.join(from, this.outputAt(this.pin(Number(name), "back")));
        return this.outputAt(this.pin(Number(name), "nc"));
      case "AO":
        return this.signalAt(Number(name), "sig");
      case "S":
        return [this.view(this.plant.get(name)!).id, "1"];
      case "P": {
        const item = this.plant.get(name) ?? this.add(name, [{ name: "State", form: "powered-out", roles: { "1": "signal", "2": "return" }, signal: "24 V DC" }]);
        const had = this.views.has(item.id);
        const v = this.view(item);
        if (!had) this.join([v.id, "2"], this.back());
        return [v.id, "1"];
      }
      case "F":
      case "G":
        return through(this.view(this.contact(name, kind === "G")).id, ["1", "2"], this.turned(x));
      case "THRU": {
        const item = this.plant.get(name) ?? this.add(name, [{ name: "Link", form: "through", roles: { "1": "in", "2": "out" } }]);
        return through(this.view(item).id, ["1", "2"]);
      }
      case "ES":
      case "PB":
        return part("pushbutton", { contact: kind === "ES" ? "nc" : "no" }, undefined, kind === "ES" ? "STOP" : "RESET");
      case "SEL": {
        const e = this.parts.get("SEL") ?? this.put("selector", { params: { positions: "3", poles: 2, made: "1;2" } });
        this.parts.set("SEL", e);
        return through(e.id, [`${name}3`, `${name}4`]);
      }
      case "OL":
        return part("isolator", { function: "overload", poles: 3, aux: 1 }, ["97", "98"]);
      case "MCB":
        return part("isolator", { function: "breaker", poles: 1, rating: "6A" }, ["1", "2"]);
      case "FUSE":
        return part("fuse", { rating: "2A" });
      case "T":
      case "TF":
      case "TK":
        return part("terminal", { strip: "X1", ...(kind === "TF" ? { function: "fuse" } : kind === "TK" ? { function: "disconnect" } : {}) });
      default:
        throw new Error(`The bench has no ${x}`);
    }
  }
  /** A net wired on from a terminal: the terminal it comes out at. */
  run(net: Net, from: Ref): Ref {
    if (typeof net === "string") return this.leaf(net, from);
    if ("far" in net) return this.on(this.far(), () => this.run(net.far, from));
    if ("co" in net) {
      const e = this.contactOf(net.co, "co");
      this.join(this.run(net.yes, from), [e.id, "14"]);
      this.join(this.run(net.no, from), [e.id, "12"]);
      return [e.id, "11"];
    }
    if ("line" in net) return net.line.reduce<Ref>((at, x) => this.run(x, at), from);
    const ends = net.beside.map((x) => this.run(x, from));
    // Two that come out at one part's terminals, as two outputs of a module do, meet on a terminal of the strip.
    if (new Set(ends.map((e) => e[0])).size < ends.length) {
      const t = this.put("terminal", { params: { strip: "X8" } });
      const [a, b] = topToFoot(t);
      for (const e of ends) this.join(e, [t.id, a]);
      return [t.id, b];
    }
    for (const e of ends.slice(1)) this.join(e, ends[0]!);
    return ends[0]!;
  }

  /** Relays that work nothing: no contact of theirs is drawn. */
  idle(): string[] {
    return [...this.coils].filter(([, k]) => !this.project.pages.some((pg) => pg.elements.some((e) => e.symbol === "contact" && e.links.includes(k.id)))).map(([name]) => name);
  }
  /** Whether there's a relay or a contact that could be any line's yet: one that works nothing, or isn't wired, or is on no relay. */
  get spare(): boolean {
    return this.spares || this.idle().length > 0;
  }
  private spares = false;
  /** Something else on the sheet that's still to do, and is nothing to do with what's being asked about. */
  beside(which: (typeof BESIDE)[number]): void {
    const lit = (from: Ref) => { const lamp = this.put("lamp"); const [a, b] = topToFoot(lamp); this.join(from, [lamp.id, a]); this.join([lamp.id, b], this.back()); };
    const hang = (e: Element, end: string) => this.join(this.flip() ? this.back() : this.live(), [e.id, end]);
    switch (which) {
      case "a spare terminal off the rail":
        return hang(this.put("terminal", { params: { strip: "X9" } }), "1");
      case "a fuse with nothing on it":
        return hang(this.put("fuse"), topToFoot(this.put("fuse"))[0]);
      case "an arrow that goes nowhere":
        return hang(this.put("link", { label: "NOWHERE" }), "1");
      case "a plant wired on one side": {
        const item = this.add(`half ${this.ends++}`, [{ name: "Run", form: "contact", roles: { "1": "common", "2": "no" } }]);
        return this.join(this.live(), [this.view(item).id, "1"]);
      }
      case "a plant that says nothing": {
        const item = addPlant(this.project, "", "Box", ["1", "2"], { prefix: "B", points: [{ name: "Point", form: "contact", pins: ["1", "2"] }] });
        const v = this.view(item);
        this.join(this.live(), [v.id, "1"]);
        return lit([v.id, "2"]);
      }
      case "a relay with nothing on it":
        this.put("coil");
        break;
      case "a relay that works nothing": {
        const k = this.put("coil");
        this.join(this.run("PB:other", this.live()), [k.id, "A1"]);
        this.join([k.id, "A2"], this.back());
        break;
      }
      case "a contact on no relay": {
        const e = this.put("contact");
        const [a, b] = topToFoot(e);
        this.join(this.live(), [e.id, a]);
        lit([e.id, b]);
        break;
      }
      case "a contact with nothing on it":
        this.put("contact", { params: { contact: "no" } });
        break;
      case "a contact wired on one side": {
        const e = this.put("contact");
        hang(e, topToFoot(e)[0]);
        break;
      }
    }
    this.spares = true;
  }

  /** Whether one thing's in a net, or in what works the relays in it, and theirs; `rails`, by what switches the rail it comes off too. */
  has(net: Net, leaf: RegExp, rails = false, seen = new Set<string>()): boolean {
    const on = (name: string): boolean => { if (seen.has(name)) return false; seen.add(name); const n = this.nets.get(name) ?? this.follows.get(name); return (!!n && this.has(n, leaf, rails, seen)) || (rails && this.offRail.has(name) && on("RAIL")); };
    return leavesOf(net).some((x) => leaf.test(x) || (/^(K|N|F|G):/.test(x) && on(x.slice(2))) || (/^ISN?T?:K:/.test(x) && on(x.slice(x.indexOf("K:") + 2)))) || (typeof net !== "string" && partsOf(net).some((n) => typeof n !== "string" && "co" in n && on(n.co)));
  }

  /** Everything in the nets that's worked by hand, as Simulate has it. */
  handOf(x: string): string {
    const cut = x.indexOf(":");
    const [kind, name] = cut < 0 ? [x, ""] : [x.slice(0, cut), x.slice(cut + 1)];
    if (kind === "DO") return pointRef(this.outputs.id, `DO${name}`);
    if (kind === "AO") return pointRef(this.signals!.id, `AO${name}`);
    if (kind === "S") return pointRef(this.plant.get(name)!.id, "Signal");
    if (kind === "F" || kind === "P") return pointRef(this.plant.get(name)!.id, "State");
    return this.parts.get(x)!.id;
  }
}
