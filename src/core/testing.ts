/**
 * For tests: a control circuit's CCT and 0V busbars, each on its own
 * distribution, as most simulation tests need, fed by an Incoming supply of
 * their own off the sheet's edge (v0.8 E55: only a drawn source feeds
 * anything). `bare` leaves the supply out.
 */
import type { Distribution, Element, PinRole, PlantItem, Project } from "./model";
import { addElement, addPlant, addSupply, connect, conductorsOf, placePlantView, updateDistribution } from "./ops";
import { terminalNames } from "./symbols";

/** A 24 V DC Controls supply, its +V named CCT and its 0V 0V, made once. */
export function controls(project: Project): { cct: Distribution; ov: Distribution } {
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
