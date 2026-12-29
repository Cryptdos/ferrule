/**
 * Fields in labels (DESIGN.md §8): `{plant:p1.tag}` or `{plant:SF-01.description}`
 * fill in from the plant list, so section titles, motor labels and door
 * labels always match the plant tag. The plant can be named by id (what the
 * UI inserts; survives renaming) or by tag.
 */
import { SUPPLY_SYSTEMS, plantLabel } from "./model";
import type { Distribution, Network, Page, PlantItem, Project, ProjectInfo, Supply } from "./model";
import type { ProjectDevice } from "./devices";
import { viewsOf } from "./modules";
import { networkMembers } from "./addresses";

/** A plant's fields: its tag and description, and (v0.8 E335) its places, its device and its networks (no address, v0.9 E678). */
const FIELD = /\{plant:([^.}]+)\.(tag|description|places|device|network)\}/g;
/** Project fields for cover sheets and labels: {project:title}, {project:drawingNo}… plus {sheets} and {rev}. */
const PROJECT_FIELD = /\{project:([A-Za-z]+)\}/g;
/** The latest revision's other columns (v0.8 E335): `{rev:date}`, `{rev:by}`, `{rev:description}`. */
const REV_FIELD = /\{rev:(date|by|description)\}/g;
/** A network's line (v0.8 E335): `{network:<id>}`, its name and protocol (its settings with them till v0.9 E678). */
const NET_FIELD = /\{network:([^}]+)\}/g;
/** A supply's conductor (v0.8 E335): `{supply:<id>}`, its name, its supply's voltage and its tag. */
const SUPPLY_FIELD = /\{supply:([^}]+)\}/g;

type FieldProject = Pick<Project, "plant"> &
  Partial<Pick<Project, "project" | "pages" | "revisions" | "networks" | "supplies" | "distributions" | "devices">>;

/** Where a text is drawn, for `{sheet}`: its sheet, or the element it's on (its sheet found when it's asked for). */
interface FieldPlace {
  page?: Pick<Page, "number">;
  el?: string;
}

/** A network's line: *Bus 1 · Modbus RTU*, no settings (v0.9 E678, R58). */
function networkLine(net: Network): string {
  return [net.name, net.protocol].filter(Boolean).join(" · ");
}
/** A supply's voltage as it's said: *24 V DC*, *400 V AC*; nothing where it's not set. */
function voltageText(s: Supply): string {
  if (!(s.voltage > 0)) return "";
  const ac = SUPPLY_SYSTEMS.find((x) => x.value === s.system)?.ac ?? false;
  return `${s.system === "dc-split" ? "±" : ""}${s.voltage} V ${ac ? "AC" : "DC"}`;
}
/** A supply's conductor as its rails carry it: *24DC · 24 V DC (4)*. */
function conductorLine(project: FieldProject, d: Distribution): string {
  const s = project.supplies?.find((x) => x.id === d.supply);
  const v = s ? voltageText(s) : "";
  return `${[d.name, v].filter(Boolean).join(" · ")}${d.tag !== undefined ? ` (${d.tag})` : ""}`;
}
/** A plant's field (v0.8 E335 adds places, device and network). */
function plantField(project: FieldProject, p: PlantItem, field: string): string {
  if (field === "tag") return plantLabel(p);
  if (field === "description") return p.description;
  // Its tag with its places after it, as a view's tag line prints them (v0.8 E343): *U18-60 (18-60)*.
  if (field === "places") {
    const at = project.pages ? [...new Set(viewsOf(project as Project, p.id).map((v) => v.address))].join(", ") : "";
    return at ? `${plantLabel(p)} (${at})` : plantLabel(p);
  }
  if (field === "device") {
    const d = (project.devices as ProjectDevice[] | undefined)?.find((x) => x.id === p.device);
    return d ? [d.maker, d.part].filter(Boolean).join(" ") || d.name : "";
  }
  // The networks it's on, by name alone (*Bus 1*): its address with each till v0.9 E678 (R58).
  return (project.networks ?? [])
    .filter((net) => networkMembers(project as Project, net).some((m) => m.item.id === p.id))
    .map((net) => net.name)
    .join(", ");
}

/**
 * A text with its fields filled in. `at` says where it's drawn, for `{sheet}`; with nowhere (a project detail), it
 * stays as typed, as does any field whose plant, network or supply is gone.
 */
export function resolveFields(text: string, project: FieldProject, at?: FieldPlace): string {
  if (!text.includes("{")) return text;
  let out = text.replace(FIELD, (whole, ref: string, field: string) => {
    const p = project.plant.find((x) => x.id === ref) ?? project.plant.find((x) => x.tag === ref);
    // A plant not yet numbered shows its prefix and "?", like any other part.
    return p ? plantField(project, p, field) : whole;
  });
  if (project.project) {
    const info = project.project as unknown as Record<string, string>;
    out = out.replace(PROJECT_FIELD, (whole, key: string) => (typeof info[key] === "string" ? info[key]! : whole));
  }
  if (project.pages) out = out.replace(/\{sheets\}/g, String(project.pages.filter((p) => !(p as { surface?: true }).surface).length));
  if (out.includes("{sheet}")) {
    const page = at?.page ?? (at?.el && project.pages ? project.pages.find((pg) => pg.elements.some((e) => e.id === at.el)) : undefined);
    if (page) out = out.replace(/\{sheet\}/g, String(page.number));
  }
  if (project.revisions) {
    const last = project.revisions[project.revisions.length - 1];
    out = out.replace(/\{rev\}/g, last?.rev ?? "");
    out = out.replace(REV_FIELD, (_w, k: string) => (!last ? "" : k === "date" ? last.date : k === "by" ? last.drawnBy : last.description));
  }
  if (project.networks) out = out.replace(NET_FIELD, (whole, id: string) => {
    const net = project.networks!.find((n) => n.id === id);
    return net ? networkLine(net) : whole;
  });
  if (project.distributions) out = out.replace(SUPPLY_FIELD, (whole, id: string) => {
    const d = project.distributions!.find((x) => x.id === id);
    return d ? conductorLine(project, d) : whole;
  });
  return out;
}

/**
 * The project's details, by their names in the Project window: one list, read by the window and by the field
 * picker (v0.8 E176), so a detail added later is offered as a field without being added twice. The serial
 * number is never typed (v0.8 E7): the window shows it read only.
 */
export const PROJECT_FIELDS: { key: keyof ProjectInfo; label: string; typed: boolean }[] = [
  { key: "title", label: "Project", typed: true },
  { key: "panelName", label: "Panel name", typed: true },
  { key: "client", label: "Client", typed: true },
  { key: "jobNo", label: "Job no.", typed: true },
  { key: "drawingNo", label: "Drawing ref.", typed: true },
  { key: "serialNo", label: "Serial no.", typed: false },
  { key: "drawnBy", label: "Drawn by", typed: true },
  { key: "drawnDate", label: "Drawn date", typed: true },
  { key: "checkedBy", label: "Checked by", typed: true },
  { key: "checkedDate", label: "Checked date", typed: true },
];

export interface FieldChoice {
  /** What goes in the text: `{project:serialNo}`. */
  field: string;
  /** Its name, as the Project window or the plant list says it. */
  name: string;
  /** What it gives now. */
  now: string;
  /** The item it's of, where its group folds by item (a plant's fields, v0.8 E334): its tag. */
  of?: string;
  /** What that item is, after its tag on its fold (a plant's description, v0.9 E498: *U1-21 • Supply fan*). */
  ofSays?: string;
  /** A conductor's colour code (v0.8 E348): its line shows the colour as a swatch beside its name. */
  colour?: string;
}

/**
 * Every field a text can take (v0.8 E176, E335), in groups: *Project* (each detail), *Sheet* (this sheet's number
 * and the count), *Revision* (the latest's number, date, by and description), *Plant* (each item's tag, description,
 * places, device and network, folded by item), *Networks* (each one's line) and *Supplies* (each conductor). Each with
 * what it gives now, `{sheet}` on the sheet `at` says.
 */
export function fieldChoices(project: FieldProject & Pick<Project, "project">, at?: FieldPlace): { group: string; fields: FieldChoice[] }[] {
  const now = (field: string) => resolveFields(field, project, at);
  const proj: FieldChoice[] = PROJECT_FIELDS.map((f) => ({ field: `{project:${f.key}}`, name: f.label, now: now(`{project:${f.key}}`) }));
  const sheet: FieldChoice[] = [
    { field: "{sheet}", name: "This sheet", now: now("{sheet}") },
    { field: "{sheets}", name: "Sheet count", now: now("{sheets}") },
  ];
  const rev: FieldChoice[] = [
    { field: "{rev}", name: "Latest revision", now: now("{rev}") },
    { field: "{rev:date}", name: "Revision date", now: now("{rev:date}") },
    { field: "{rev:by}", name: "Revision by", now: now("{rev:by}") },
    { field: "{rev:description}", name: "Revision description", now: now("{rev:description}") },
  ];
  const PLANT: [string, string][] = [
    ["tag", "tag"],
    ["description", "description"],
    ["places", "places"],
    ["device", "device"],
    ["network", "network"],
  ];
  // The networks each plant is on, worked out once a network rather than once a plant (each a trace of its wiring): on
  // KS-01 with its network concept, a plant at a time took over a minute. The same words as `plantField` gives.
  const onNets = new Map<string, string[]>();
  for (const net of project.networks ?? [])
    for (const id of new Set(networkMembers(project as Project, net).map((m) => m.item.id))) onNets.set(id, [...(onNets.get(id) ?? []), net.name]);
  const nowOf = (p: PlantItem, k: string) => (k === "network" ? (onNets.get(p.id) ?? []).join(", ") : now(`{plant:${p.id}.${k}}`));
  const plant: FieldChoice[] = project.plant.flatMap((p) =>
    PLANT.map(([k, name]) => ({ field: `{plant:${p.id}.${k}}`, name: `${plantLabel(p)} ${name}`, now: nowOf(p, k), of: plantLabel(p), ...(p.description?.trim() ? { ofSays: p.description.trim() } : {}) })),
  );
  const nets: FieldChoice[] = (project.networks ?? []).map((n) => ({ field: `{network:${n.id}}`, name: n.name, now: networkLine(n) }));
  const sups: FieldChoice[] = (project.distributions ?? []).map((d) => ({
    field: `{supply:${d.id}}`,
    name: `${project.supplies?.find((x) => x.id === d.supply)?.name ?? "Supply"} ${d.name}`,
    now: conductorLine(project, d),
    ...(d.colour ? { colour: d.colour } : {}),
  }));
  return [
    { group: "Project", fields: proj },
    { group: "Sheet", fields: sheet },
    ...(project.revisions ? [{ group: "Revision", fields: rev }] : []),
    ...(plant.length ? [{ group: "Plant", fields: plant }] : []),
    ...(nets.length ? [{ group: "Networks", fields: nets }] : []),
    ...(sups.length ? [{ group: "Supplies", fields: sups }] : []),
  ];
}

/** Plant ids a text refers to (used when stamping templates). */
export function fieldPlantRefs(text: string): string[] {
  return [...text.matchAll(FIELD)].map((m) => m[1]!);
}

/** Swap plant references in a text, e.g. when stamping a template for another fan. */
export function remapFields(text: string, map: Map<string, string>): string {
  return text.replace(FIELD, (whole, ref: string, field: string) => (map.has(ref) ? `{plant:${map.get(ref)}.${field}}` : whole));
}

/**
 * The drafting characters *Characters and fields* offers (v0.8 E306, E334, E335). The
 * drawing font has Ω, µ, °, Ø, ±, ², ³, × and Δ; the rest are drawn by whatever font the browser falls back to, on the sheet
 * and in the PDF, and nothing warns.
 */
export const DRAFTING_CHARACTERS: { char: string; name: string }[] = [
  { char: "⏚", name: "Earth" },
  { char: "⊥", name: "Up tack (earth, functional)" },
  { char: "Ω", name: "Ohm" },
  { char: "µ", name: "Micro" },
  { char: "⎓", name: "Direct current" },
  { char: "∿", name: "Alternating current" },
  { char: "⏻", name: "Power" },
  { char: "⏼", name: "Power on-off" },
  { char: "⏽", name: "Power on" },
  { char: "⭘", name: "Power off" },
  { char: "°", name: "Degree" },
  { char: "⏾", name: "Sleep" },
  { char: "¬", name: "Not" },
  { char: "Ø", name: "Diameter" },
  // v0.9 E499: the diameter sign beside Ø, which stays.
  { char: "⌀", name: "Diameter sign" },
  { char: "±", name: "Plus or minus" },
  { char: "²", name: "Squared" },
  { char: "³", name: "Cubed" },
  // v0.8 E335.
  { char: "Δ", name: "Delta (difference)" },
  { char: "≤", name: "Less than or equal" },
  { char: "≥", name: "Greater than or equal" },
  { char: "≈", name: "Approximately" },
  { char: "→", name: "Arrow" },
  { char: "×", name: "Times" },
  { char: "½", name: "Half" },
  // v0.9 E499 (as drafted). osifont has № • ⌀; the rest print in the system's symbol font, as ⏚, ∿ and → do.
  { char: "℃", name: "Degree Celsius" },
  { char: "№", name: "Numero" },
  { char: "•", name: "Bullet" },
  { char: "✓", name: "Tick" },
  { char: "✕", name: "Cross" },
  { char: "↯", name: "Electric shock" },
  { char: "⊛", name: "Circled asterisk" },
  ...["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"].map((char, i) => ({ char, name: `Circled ${i + 1}` })),
];
