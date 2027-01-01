import { addElement, addSupply, addSwitchedLine, conductorsOf, connect, updateDistribution } from "./ops";
import { newProject, type Distribution, type Element, type Project, type Segment, type SupplySystem } from "./model";
import { sizeFrom, sizeOfLeg } from "./wiresizes";

/** For tests (v0.9 E921, E928): a sheet with a supply's lines along the top and its neutral along the foot too, in sizes. */
export function sizesPanel(sizes: string[] = ["2.5", "2.5"], more: { system?: SupplySystem; voltage?: number; names?: string[] } = {}) {
  const p = newProject("t");
  const pg = p.pages[0]!;
  const names = more.names ?? (sizes.length === 4 ? ["L1", "L2", "L3", "N"] : ["L", "N"]);
  const colours = sizes.length === 4 ? ["Bn", "Bk", "Gy", "Bu"] : ["Bn", "Bu"];
  const sup = addSupply(p, { name: "Mains", voltage: more.voltage ?? 230, system: more.system ?? (sizes.length === 4 ? "3ph-n" : "1ph"), conductors: names.map((name, i) => ({ name, colour: colours[i]! })) });
  const lines = conductorsOf(p, sup.id);
  lines.forEach((d, i) => { if (sizes[i]) updateDistribution(p, d.id, { size: sizes[i]! }); });
  const put = (symbol: string, x: number, y: number, opts: Parameters<typeof addElement>[4] = {}) => addElement(p, pg.id, symbol, [x, y], opts);
  const rail = (d: Distribution, y: number) => put("rail", 4, y, { params: { dist: d.id, length: 140 } });
  const rails = lines.map((d, i) => rail(d, 4 + 2 * i));
  const foot = rail(lines.at(-1)!, 84);
  type End = readonly [Element, string];
  const w = (a: End, b: End): Segment => connect(p, pg.id, [a[0].id, a[1]], [b[0].id, b[1]]);
  const on = (bar: Element, x: number): End => [bar, String(x - bar.pos[0])];
  const breaker = (x: number, poles = 1, more: Record<string, string | number> = {}) => put("isolator", x, 20, { params: { function: "breaker", poles, ...more } });
  /** A wire's size and where it's from. */
  const said = (s: Segment) => { const z = sizeOfLeg(p, s); return z.own ? `${z.size} here` : [z.size, sizeFrom(p, z)].filter(Boolean).join(", "); };
  return { p, pg, sup, lines, rails, foot, put, rail, w, on, breaker, said, switched: (from: Distribution, name: string) => addSwitchedLine(p, from.id, { name }) };
}
export const sizesOn = (p: Project, segs: readonly Segment[]): string[] => segs.map((s) => sizeOfLeg(p, s).size);
