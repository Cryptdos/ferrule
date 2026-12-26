/** v0.9.x4 step 23: E154 b, what's on rails and screwed down modelled, plants by their class and mark; E153 and E158 in 3D. */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Project } from "./model";
import { addElement, addGaItem, addPlant, addProjectDevice, ensurePanel, setPanelSize } from "./ops";
import { setPlantDesign } from "./design";
import { TONE } from "./models3d";
import { panel3d, type Block3d } from "./panel3d";
import { bounds, statesOf, type Solid } from "./solids";
import { EARTH_GREEN } from "./termmodels3d";

const ks = buildKs01(null);
const v = panel3d(ks.project)!;
const texts = (s: readonly Solid[]): string[] => s.flatMap((x) => (x.t === "text" ? [x.s] : x.t === "group" ? texts(x.parts) : []));
const colours = (s: readonly Solid[]): string[] => s.flatMap((x) => (x.t === "group" ? colours(x.parts) : [x.c]));
/** A part's size in its model's own frame: across, down and out. */
const size = (b: Block3d): [number, number, number] => {
  const along = (k: readonly number[]) => Math.abs(k[0]!) * (b.x[1] - b.x[0]) + Math.abs(k[1]!) * (b.y[1] - b.y[0]) + Math.abs(k[2]!) * (b.z[1] - b.z[0]);
  return [along(b.frame!.u), along(b.frame!.v), along(b.frame!.n)];
};
/** A panel with one part on its backplate. */
function plate() {
  const p: Project = newProject("x");
  ensurePanel(p);
  setPanelSize(p, { w: 600, h: 800, d: 250 });
  return { p, pg: p.pages[0]!, back: p.pages.find((x) => x.ga?.view === "backplate")! };
}
const only = (p: Project) => panel3d(p)!.blocks.filter((b) => !b.door)[0]!;

describe("E154: a fresh panel with no part left a box", () => {
  test("CP-01, CP-02, DB-01 and KS-01: what's left a box is what has no model: a heater with no device to say it's one, a supply standing on its own, a generic part (v0.9 E226, E260)", () => {
    const left = [ks.project, buildCp01(null).project, buildCp02(null).project, buildDb01(null).project].map((p) => panel3d(p)!.blocks.filter((b) => !b.model).map((b) => b.name.replace(/\d+-\d+/, "#")));
    // KS-01's tray drawn as a UPS sled (v0.9 E285), so it has a model now.
    expect(left).toEqual([["CL1", "Heater", "BR1", "Standing UPS"], [], [], []]);
  }, 60_000);
  test("each is made from its device's size, in its own frame, turned where it's on an upright rail or a way", () => {
    // A cut-out's strip, a grommet's and an oval's (v0.9 E279), lies over both faces of its sheet.
    for (const b of v.blocks.filter((x) => x.model && !x.door && x.kind !== "shaft" && !/gland|Grommet|Cable pass/.test(x.name))) {
      // A filter fan is put through its side from outside: its frame and gasket are past the sheet (v0.9 E195).
      // So is a louvre (v0.9 E358): its hood outside, its frame in the cut-out.
      const past = b.name.startsWith("M29-33") || b.name === "Louvre" ? 20 : 0.1;
      const s = bounds(b.model!);
      const [w, h, d] = size(b);
      // A UPS sled's lips stand above its top edge, the tray's (v0.9 E285).
      if (b.name === "TRAY") s.y[0] += 15;
      // A block switch's lever, upright in its own frame (it lies across at rest), reaches a little past its foot (v0.9 E271).
      if (b.name.startsWith("Q36-10")) s.y[1] -= 2;
      expect([b.name, s.x[0] >= -1.6, s.x[1] <= w + 1.6, s.y[0] >= -1.6, s.y[1] <= h + 1.6, s.z[0] >= -past, s.z[1] <= d * 1.2 + 2, s.z[1] >= d * 0.9]).toEqual([b.name, true, true, true, true, true, true, true]);
    }
  });
});

describe("E154: a model by what a part is", () => {
  test("a breaker's toggles, a contactor's plunger, a relay's light: each named for what it does in Simulate", () => {
    const { p, pg, back } = plate();
    const put = (symbol: string, params: Record<string, string | number>, w: number, h: number) => {
      const el = addElement(p, pg.id, symbol, [20, 20], { params });
      const it = addGaItem(p, back.id, { kind: "device", x: 50, y: 50, w, h, refs: [el.id] });
      const b = panel3d(p)!.blocks.find((x) => x.id === it.id)!;
      return { b, states: statesOf(b.model!).sort(), el, it };
    };
    expect(put("isolator", { function: "breaker", poles: 3 }, 54, 85).states).toEqual(["closed", "toggle"]);
    // A contactor's carrier goes in while its coil's on (v0.9 E276): it has no light of its own.
    expect(put("coil", { type: "contactor" }, 45, 85).states).toEqual(["plunger"]);
    expect(put("coil", { type: "relay" }, 27, 80).states).toEqual(["coil", "lever"]);
    expect(put("coil", { type: "timer" }, 18, 90).states).toEqual(["coil", "timed"]);
    expect(put("fuse", {}, 18, 80).states).toEqual(["blown"]);
    expect(put("isolator", { poles: 3 }, 60, 90).states).toEqual(["turn"]);
    // A door isolator's body shows whether it's on, as the handle does (v0.9 E360).
    expect(put("isolator", { poles: 3, operator: "door" }, 60, 90).states).toEqual(["turn"]);
  });
  test("E158: a modular switch disconnector has one red toggle, whatever its poles, and its strip", () => {
    // MAINS (Q14-6), on the plate beside the fan; the pan's is a block (v0.9 E187).
    const b = v.blocks.find((x) => /^Q14-6\b/.test(x.name) && x.kind === "device")!;
    const toggle = b.model!.find((s) => s.t === "group" && s.key === "toggle") as Extract<Solid, { t: "group" }>;
    expect(colours(toggle.parts)).toEqual([TONE.red]);
    // Across all its poles (v0.9 E276: in its window, short of its edges).
    expect(bounds(toggle.parts).x[1] - bounds(toggle.parts).x[0]).toBeGreaterThan(0.75 * (bounds(b.model!).x[1] - bounds(b.model!).x[0]));
  });
  test("plant: its mark, never its letters (v0.9 E288); a controller's modules one family, plugs by what they carry", () => {
    const { p, back } = plate();
    const kind = (prefix: string, mark?: "power-supply" | "battery" | "meter") => {
      const it = addPlant(p, "", "x", ["1", "2"], { prefix });
      if (mark) setPlantDesign(p, it.id, { mark });
      setPlantDesign(p, it.id, { inPanel: true });
      const g = addGaItem(p, back.id, { kind: "device", x: 50, y: 50, w: 90, h: 120, refs: [], module: it.id });
      const m = panel3d(p)!.blocks.find((b) => b.id === g.id)!.model;
      return m ? [m.length, statesOf(m).join()] : null;
    };
    expect(kind("T", "power-supply")![1]).toBe("power");
    // Not by its letters (v0.9 E288): they're the user's, so T, C and K say nothing of what it is; a battery is its mark.
    expect(kind("T")).toBeNull();
    expect(kind("C")).toBeNull();
    expect(kind("K")).toBeNull();
    expect(kind("X", "battery")).not.toBeNull();
    expect(String(kind("P", "meter")![1])).toContain("pulse");
    expect(kind("E")).toBeNull();
    const cp = panel3d(buildCp02(null).project)!;
    const says = new Set(cp.blocks.filter((b) => b.plant).flatMap((b) => texts(b.model ?? [])));
    for (const s of ["PSU", "CPU", "DI", "DO", "UIO"]) expect(says.has(s)).toBe(true);
  }, 30_000);
  test("a terminal strip is its blocks as they're built: their markers, its earths green and yellow, its ends", () => {
    const b = v.blocks.find((x) => x.model && x.els && x.els.length > 5 && texts(x.model).length > 5)!;
    // Its earths' green is the anatomy's (v0.9 E453), a yellow stripe down one side.
    expect(colours(b.model!)).toEqual(expect.arrayContaining([EARTH_GREEN, TONE.yellow]));
    expect(texts(b.model!).length).toBeGreaterThan(5);
  });
  test("E153: a pan assembly has its busbar, its rails and its bars, a screw a hole; its breakers stand on it, their tops to the busbar", () => {
    const b = v.blocks.find((x) => x.kind === "assembly")!;
    expect(b.model!.filter((s) => s.t === "box" && s.c === TONE.copper).length).toBe(1);
    expect(b.model!.filter((s) => s.t === "box" && s.c === TONE.brass).length).toBe(4);
    const down = (id: string) => v.blocks.find((x) => x.els?.includes(id))!.frame!.v;
    expect(down(ks.parts.panLights!.id)).toEqual([-1, 0, 0]);
    // Way 5 is on the left too since the ways are numbered as a board's are (v0.9 E185); way 2 is the right's.
    expect(down(ks.parts.panPumpWay!.id)).toEqual([-1, 0, 0]);
    expect(v.blocks.find((x) => x.name.startsWith("F36-54"))!.frame!.v).toEqual([1, 0, 0]);
  });
  test("a socket is the metal-clad one settled on, wherever it's fitted: its plate, its RCD, a switch and a face a gang", () => {
    const at = (w: number, h: number, mounting: "din" | "backplate") => {
      const { p, pg, back } = plate();
      const el = addElement(p, pg.id, "socket", [20, 20]);
      el.device = addProjectDevice(p, { name: "S", maker: "", part: "", kind: "socket", w, h, d: 55, mounting: [mounting] }).id;
      addGaItem(p, back.id, { kind: "device", x: 50, y: 50, w, h, refs: [el.id] });
      const m = only(p).model!;
      const s = bounds(m);
      expect([s.x[0] >= -0.01, s.x[1] <= w + 0.01, s.y[0] >= -0.01, s.y[1] <= h + 0.01, s.z[1] <= 55.1]).toEqual([true, true, true, true, true]);
      // What's on its plate is v0.9 E194's, with its step's tests.
      return m.length;
    };
    for (const [w, h, on] of [[146, 146, "backplate"], [86, 86, "backplate"], [45, 90, "din"], [146, 86, "backplate"], [215, 138, "din"]] as const) expect(at(w, h, on)).toBeGreaterThanOrEqual(15);
  });
  test("trunking has its fingers", () => {
    const t = plate();
    addGaItem(t.p, t.back.id, { kind: "trunking", x: 20, y: 20, w: 40, h: 500, upright: true });
    const run = only(t.p);
    expect(size(run).slice(0, 2)).toEqual([500, 40]);
    expect(run.model!.length).toBeGreaterThan(60);
  });
  test("with no depth set it stands at a usual one for what it is, and says so", () => {
    const { p, pg, back } = plate();
    const el = addElement(p, pg.id, "isolator", [20, 20], { params: { function: "breaker" } });
    addGaItem(p, back.id, { kind: "device", x: 50, y: 50, w: 18, h: 85, refs: [el.id] });
    // From the plate's face, 51 mm off the back (v0.9 E203).
    expect([only(p).z[1] - only(p).z[0], only(p).guessed]).toEqual([70, true]);
  });
});

describe("R45: nothing on a model is anyone's", () => {
  test("what's written on them is a rating, a number or what a part is", () => {
    // A block switch's marks and poles since v0.9 E271: O, OFF, I, ON, 4P. Since v0.9 E272 the generic words on a relay, a
    // supply, a UPS, a transformer and a breaker: what a part is, its terminals and its lights, never a maker's; since
    // v0.9 E274 a switch's.
    // Since v0.9 E276 a contactor's, a modular switch's, a timer's and a thermostat's: its terminals, its lights and scales;
    // since v0.9 E283 a fuse terminal's LINE and LOAD.
    const generic = /^(A[12]|[24] CO|DC OK|BAT FAIL|BAT DISCH\.|BAT|DC|DC UPS|DC power supply|V ADJ|Output .*|[+\-| ]+|L +N +PE|Control transformer|Primary|Secondary|N|L|RCBO 30 mA|\d+ ?V|\d+ VA +50\/60 Hz|Industrial switch|Managed switch|P1 +0V +0V +P2 +RELAY|Power|Status|USB|IP|Isolator|Contactor|\d\/[LT]\d|\d+(NO|NC)|\d NO( +\d NC)?|\d NC|S|s|m|h|d|U|R|°C|Heating \(NC\)|Cooling \(NO\)|LINE|LOAD)$/;
    // A terminal's marker its supply's name where its supply marks with its name (v0.9 E483: KS-01's UL), the designer's.
    const ok = /^(\d+(\.\d+)? ?(A|V|V DC|V AC|Hz)?|T|kWh|m³|X\d+|L[123]|PSU|CPU|ADAP|0 OFF|I ON|O|OFF|I|ON|\d+P|DI|DO|UIO|AI|AO|X?\d*[A-Z]?\d+-\d+.*|\d+|UL)$/;
    const said = v.blocks.filter((b) => !b.door && b.kind !== "label").flatMap((b) => texts(b.model ?? []));
    expect(said.filter((s) => s && !ok.test(s) && !generic.test(s))).toEqual([]);
  });
});
