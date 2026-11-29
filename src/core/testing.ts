/**
 * For tests: a control circuit's CCT and 0V busbars, each on its own
 * distribution, as most simulation tests need. With no Incoming supply drawn
 * they're the supply and return.
 */
import type { Distribution, Element, Project } from "./model";
import { addElement, addSupply, conductorsOf, updateDistribution } from "./ops";

/** A 24 V DC Controls supply, its +V named CCT and its 0V 0V, made once. */
export function controls(project: Project): { cct: Distribution; ov: Distribution } {
  const s = project.supplies.find((x) => x.name === "Controls") ?? addSupply(project, { name: "Controls", voltage: 24, system: "dc", conductors: [{ name: "CCT" }, { name: "0V" }] });
  const [cct, ov] = conductorsOf(project, s.id);
  return { cct: cct!, ov: ov! };
}

export function controlBusbars(project: Project, pageId: string, top = 10, bottom = 80, length = 140): { cct: Element; ov: Element } {
  const d = controls(project);
  const cct = addElement(project, pageId, "rail", [0, top], { params: { dist: d.cct.id, length } });
  const ov = addElement(project, pageId, "rail", [0, bottom], { params: { dist: d.ov.id, length } });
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
