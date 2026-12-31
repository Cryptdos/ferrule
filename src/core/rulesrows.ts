/**
 * The panel's rules of thumb, and the figures its terminal strips are laid out to beside their tables, as property lists
 * (v0.9 E855). Each is Ferrule's till it's typed over, and Ferrule's again emptied or *Reset*.
 */
import { layoutRules } from "./ga";
import type { GridRow } from "./grid";
import type { Project } from "./model";
import { setLayoutRules, setTermFigure } from "./ops";
import { termFigures, type MarkerSide } from "./termrules";

type RuleKey = "trunkingRoom" | "spareRail" | "doorEdge" | "doorThickness" | "markSpacing";
const RULES: { key: RuleKey; label: string; unit: string; step: number; max?: number; why: string }[] = [
  { key: "trunkingRoom", label: "Room from trunking", unit: "mm", step: 5, why: "A part on a rail nearer than this to trunking alongside it: an info line in Check. A device's clearances above and below it are this until its own are set on it (Clear above, below)" },
  { key: "spareRail", label: "Spare rail", unit: "%", step: 5, max: 100, why: "A rail with less than this of its length free: an info line in Check" },
  { key: "doorEdge", label: "Door edge clearance", unit: "mm", step: 5, why: "A part on the door, or its plate, nearer a door's edge than this: a warning in Check. 0, none" },
  { key: "doorThickness", label: "Door thickness", unit: "mm", step: 0.5, why: "The door's sheet, in the 3D view: what's on the door's front stands from its face" },
  { key: "markSpacing", label: "Mark-out spacing", unit: "mm", step: 1, why: "Marks nearer than this to one another go on another pass of a mark-out or a drill step, so each figure is plainly its mark's" },
];
type FigureKey = "bracket" | "plate" | "partition" | "tolerance";
const FIGURES: { key: FigureKey; label: string; step: number; why: string }[] = [
  { key: "bracket", label: "End bracket", step: 0.5, why: "An end bracket at each end of each run" },
  { key: "plate", label: "End plate", step: 0.1, why: "Where the profile changes and at each run's right end, in the profile and colour of the block to its left" },
  { key: "partition", label: "Partition", step: 0.1, why: "Between groups that must be kept apart" },
  { key: "tolerance", label: "Tolerance a block", step: 0.1, why: "Mounting tolerance: a run's length counts each block's width and this" },
];
/** Whose a figure is: typed here, or Ferrule's, read faint. */
const whose = (own: unknown): string => (own === undefined ? "Ferrule's figures" : "here");

export function ruleOfThumbRows(project: Pick<Project, "layoutRules">): GridRow[] {
  const now = layoutRules(project);
  return RULES.map((r) => ({ id: r.key, category: "", label: r.label, value: String(now[r.key]), editor: { kind: "number", unit: r.unit, min: 0, step: r.step, ...(r.max ? { max: r.max } : {}) }, why: r.why, from: whose(project.layoutRules?.[r.key]) }));
}
/** One set, or Ferrule's again where it's empty. */
export function setRuleOfThumb(project: Project, id: string, value: string): void {
  if (RULES.some((r) => r.key === id)) setLayoutRules(project, { [id]: value.trim() === "" ? null : Number(value) });
}

export function termFigureRows(project: Project): GridRow[] {
  const now = termFigures(project);
  const own = project.layoutRules?.terminals;
  const side = (value: MarkerSide, label: string) => ({ value, label });
  return [
    ...FIGURES.map((f): GridRow => ({ id: f.key, category: "", label: f.label, value: String(now[f.key]), editor: { kind: "number", unit: "mm", min: 0, step: f.step }, why: f.why, from: whose(own?.[f.key]) })),
    { id: "markers", category: "", label: "Markers", value: now.markers, editor: { kind: "choices", options: [side("field", "Field side"), side("panel", "Panel side"), side("both", "Both sides")] }, why: "Which side a strip's number markers go to start, or both, each level marked at both its ends. Each strip can say otherwise", from: whose(own?.markers) },
  ];
}
export function setTermFigureRow(project: Project, id: string, value: string): void {
  if (id === "markers") setTermFigure(project, "markers", (value || null) as MarkerSide | null);
  else if (FIGURES.some((f) => f.key === id)) setTermFigure(project, id as FigureKey, value.trim() === "" ? null : Number(value));
}
