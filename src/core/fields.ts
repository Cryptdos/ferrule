/**
 * Short codes in text (DESIGN.md §8): `{plant:SF-01.tag}`, `{supply:UPS UL.colour}`, `{project:title}`. Each gives what
 * it's of as it is now, so section titles, motor labels, door plates and notes always say what the drawing does.
 *
 * **A code is its kind, the thing, and what of it:** `{kind:thing.what}`. The thing by its id (what's picked from a list: it
 * survives a renumber and a rename) or, typed by hand, by what it's called; with nothing asked of it, all of it on one line
 * (`{supply:UPS UL}`), where its kind has one. A code that says nothing Ferrule knows, or whose thing is gone, stays as typed.
 *
 * **Written in capitals, it gives capitals** (v0.9 E953): `.colour` is *orange*, `.Colour` *Orange* and `.COLOUR` *ORANGE*. A
 * figure with its unit, and a number, stay as they are.
 */
import { SUPPLY_SYSTEMS, WIRE_ROWS, plantLabel, sizeText } from "./model";
import type { Distribution, Element, Network, Page, PlantItem, Project, ProjectInfo, Supply, WireRow } from "./model";
import type { ProjectDevice } from "./devices";
import { viewsOf } from "./modules";
import { networkMembers } from "./addresses";
import { projectMemo, withElementIndex } from "./elementindex";
import { panelPlaceOf } from "./ga";
import { panelRows } from "./panelrows";
import { fusedRating, ratingWords } from "./schedules";
import { benchOf } from "./symbols";
import { displayTag } from "./tags";
import { colourWords } from "./wirecolours";
import { lineSize } from "./wiresizes";
import { address, locate, masterOf } from "./xref";

type FieldProject = Pick<Project, "plant"> &
  Partial<Pick<Project, "project" | "pages" | "revisions" | "networks" | "supplies" | "distributions" | "devices" | "wireRows" | "panelData" | "panel">>;

/** Where a text is drawn, for `{sheet}`: its sheet, or the element it's on (its sheet found when it's asked for). */
interface FieldPlace {
  page?: Pick<Page, "number">;
  el?: string;
  /** The labels and titles being read already (v0.9 E954): one that comes round to itself stays as typed. */
  in?: readonly string[];
}

/** What can be asked of a thing: its word in the code, its name in the list; `asIs`, a figure or a number, in no case of its own. */
interface FieldOf {
  key: string;
  name: string;
  asIs?: true;
}
/** A thing codes can be of, as its kind lists it. */
interface FieldThing {
  ref: string;
  name: string;
  /** More about it, faint after its name: a plant's description. */
  says?: string;
  colour?: string;
  /** Those of its kind's that it has, where it hasn't all of them. */
  of?: readonly string[];
}
/** A kind of thing codes are of. */
interface FieldKind {
  kind: string;
  /** Its heading in the lists. */
  group: string;
  /** What can be asked of one; none where the code is the whole of it (a project's detail). */
  of?: readonly FieldOf[];
  things(project: FieldProject): FieldThing[];
  /** What one says, by its id or its name; `key` is "" for all of it. Nothing where there's no such thing. */
  read(project: FieldProject, ref: string, key: string, at?: FieldPlace): string | undefined;
}

const same = (a: string | undefined, b: string): boolean => (a ?? "").trim().toLowerCase() === b.trim().toLowerCase();
const ALL: FieldOf = { key: "", name: "All of it" };

/** A network's line: *Bus 1 · Modbus RTU*, no settings (v0.9 E678, R58). */
const networkLine = (net: Network): string => [net.name, net.protocol].filter(Boolean).join(" · ");

// ---------------------------------------------------------------------------
// Supplies

/** A supply's voltage as it's said: *24 V DC*, *400 V AC*; nothing where it's not set. */
function voltageText(s: Supply | undefined): string {
  if (!s || !(s.voltage > 0)) return "";
  const ac = SUPPLY_SYSTEMS.find((x) => x.value === s.system)?.ac ?? false;
  return `${s.system === "dc-split" ? "±" : ""}${s.voltage} V ${ac ? "AC" : "DC"}`;
}
const supplyOf = (project: FieldProject, d: Distribution): Supply | undefined => project.supplies?.find((x) => x.id === d.supply);
/** A conductor as the Supplies window has it: *UPS UL*. */
const conductorName = (project: FieldProject, d: Distribution): string => [supplyOf(project, d)?.name, d.name].filter(Boolean).join(" ");
const builtRows = () => Object.entries(WIRE_ROWS) as [WireRow, string][];

const SUPPLY: FieldKind = {
  kind: "supply",
  group: "Supplies",
  of: [ALL, { key: "colour", name: "Colour" }, { key: "size", name: "Size", asIs: true }, { key: "voltage", name: "Voltage", asIs: true }, { key: "number", name: "Wire number", asIs: true }, { key: "name", name: "Name" }, { key: "supply", name: "Supply" }],
  things: (project) => [
    ...(project.distributions ?? []).filter((d) => d.supply).map((d) => ({ ref: d.id, name: conductorName(project, d), ...(d.colour ? { colour: d.colour } : {}) })),
    // *Supplies*' built-in rows, by their own names (v0.9 E953): what stays live is said by its wires' colour.
    ...builtRows().filter(([k]) => project.wireRows?.[k]).map(([k, name]) => ({ ref: k, name, ...(project.wireRows![k]!.colour ? { colour: project.wireRows![k]!.colour! } : {}), of: ["colour", "size", "name"] })),
  ],
  read: (project, ref, key) => {
    const built = builtRows().find(([k, name]) => same(k, ref) || same(name, ref));
    if (built) {
      const own = project.wireRows?.[built[0]];
      return key === "name" ? built[1] : key === "colour" ? colourWords(own?.colour) : key === "size" ? sizeText(own?.size ?? "") : undefined;
    }
    const all = (project.distributions ?? []).filter((d) => d.supply);
    const called = all.filter((x) => same(x.name, ref));
    const d = all.find((x) => x.id === ref) ?? all.find((x) => same(conductorName(project, x), ref)) ?? (called.length === 1 ? called[0] : undefined);
    if (!d) return undefined;
    const s = supplyOf(project, d);
    switch (key) {
      case "colour":
        return colourWords(d.colour);
      case "size":
        return sizeText(lineSize({ distributions: project.distributions! }, d).size);
      case "voltage":
        return voltageText(s);
      case "number":
        return d.tag === undefined ? "" : String(d.tag);
      case "name":
        return d.name;
      case "supply":
        return s?.name ?? "";
    }
    // As its rails carry it: *24DC · 24 V DC (4)*.
    return `${[d.name, voltageText(s)].filter(Boolean).join(" · ")}${d.tag !== undefined ? ` (${d.tag})` : ""}`;
  },
};

// ---------------------------------------------------------------------------
// Plant and networks

/** The networks each plant is on, by name, worked out once a network: a plant at a time took over a minute on KS-01. */
const netsOn = (project: FieldProject): Map<string, string[]> =>
  projectMemo(project as Project, project, "fieldNets", () => {
    const on = new Map<string, string[]>();
    for (const net of project.networks ?? [])
      for (const id of new Set(networkMembers(project as Project, net).map((m) => m.item.id))) on.set(id, [...(on.get(id) ?? []), net.name]);
    return on;
  });
const makerPart = (d: ProjectDevice | undefined): string => (d ? [d.maker, d.part].filter(Boolean).join(" ") || d.name : "");
const deviceOf = (project: FieldProject, id: string | undefined): ProjectDevice | undefined => (id ? (project.devices as ProjectDevice[] | undefined)?.find((x) => x.id === id) : undefined);

const PLANT: FieldKind = {
  kind: "plant",
  group: "Plant",
  of: [{ key: "tag", name: "Tag" }, { key: "description", name: "Description" }, { key: "system", name: "System" }, { key: "places", name: "Places" }, { key: "device", name: "Device" }, { key: "network", name: "Network" }],
  things: (project) => project.plant.map((p) => ({ ref: p.id, name: plantLabel(p), ...(p.description?.trim() ? { says: p.description.trim() } : {}) })),
  read: (project, ref, key) => {
    const p: PlantItem | undefined = project.plant.find((x) => x.id === ref) ?? project.plant.find((x) => x.tag === ref);
    switch (p && key) {
      // A plant not yet numbered shows its prefix and "?", like any other part.
      case "tag":
        return plantLabel(p!);
      case "description":
        return p!.description;
      case "system":
        return p!.system ?? "";
      // Its tag with its places after it, as a view's tag line prints them (v0.8 E343): *U18-60 (18-60)*.
      case "places": {
        const at = project.pages ? [...new Set(viewsOf(project as Project, p!.id).map((v) => v.address))].join(", ") : "";
        return at ? `${plantLabel(p!)} (${at})` : plantLabel(p!);
      }
      case "device":
        return makerPart(deviceOf(project, p!.device));
      // The networks it's on, by name alone (*Bus 1*): its address with each till v0.9 E678 (R58).
      case "network":
        return (netsOn(project).get(p!.id) ?? []).join(", ");
    }
    return undefined;
  },
};

const NETWORK: FieldKind = {
  kind: "network",
  group: "Networks",
  of: [ALL, { key: "name", name: "Name" }, { key: "protocol", name: "Protocol" }],
  things: (project) => (project.networks ?? []).map((n) => ({ ref: n.id, name: n.name })),
  read: (project, ref, key) => {
    const net = project.networks?.find((n) => n.id === ref) ?? project.networks?.find((n) => same(n.name, ref));
    return net && (key === "name" ? net.name : key === "protocol" ? (net.protocol ?? "") : networkLine(net));
  },
};

/** A device of the project's (v0.9 E954). */
const DEVICE: FieldKind = {
  kind: "device",
  group: "Devices",
  of: [{ key: "name", name: "Name" }, { key: "maker", name: "Maker" }, { key: "part", name: "Part number" }],
  things: (project) => ((project.devices ?? []) as ProjectDevice[]).map((d) => ({ ref: d.id, name: d.name, ...(d.maker || d.part ? { says: [d.maker, d.part].filter(Boolean).join(" ") } : {}) })),
  read: (project, ref, key) => {
    const d = deviceOf(project, ref) ?? (project.devices as ProjectDevice[] | undefined)?.find((x) => same(x.name, ref));
    return d && (key === "name" ? d.name : key === "maker" ? (d.maker ?? "") : (d.part ?? ""));
  },
};

// ---------------------------------------------------------------------------
// The drawing's parts (v0.9 E954)

/**
 * A part codes are of: one with a tag of its own, drawn in Draft. A contact's is its coil's, plant has codes of its own, and
 * a terminal's number is the strip's.
 */
function isPart(project: FieldProject, el: Element): boolean {
  return !["junction", "terminal", "plant-view"].includes(el.symbol) && benchOf(el) === "draft" && !masterOf(project as Project, el) && !!displayTag(el, project as Project);
}
const oneLine = (t: string): string => t.replace(/\s*\n\s*/g, " ").trim();
const PART: FieldKind = {
  kind: "part",
  group: "Parts",
  of: [{ key: "tag", name: "Tag" }, { key: "label", name: "Label" }, { key: "rating", name: "Rating", asIs: true }, { key: "device", name: "Device" }, { key: "place", name: "Sheet and column", asIs: true }, { key: "panel", name: "On the panel" }],
  things: (project) =>
    (project.pages ?? []).flatMap((pg) => pg.elements.filter((el) => isPart(project, el)).map((el) => {
      const says = oneLine(resolveFields(el.label ?? "", project, { el: el.id }));
      return { ref: el.id, name: displayTag(el, project as Project), ...(says ? { says } : {}) };
    })),
  read: (project, ref, key, at) => {
    if (!project.pages) return undefined;
    const all = project as Project;
    const q = locate(all, ref) ?? project.pages.flatMap((page) => page.elements.map((el) => ({ page, el }))).find(({ el }) => same(el.tag, ref) && isPart(project, el));
    if (!q) return undefined;
    switch (key) {
      case "tag":
        return displayTag(q.el, all);
      case "label":
        // Its own label in itself, or two that say each other.
        if (at?.el === q.el.id || at?.in?.includes(q.el.id)) return undefined;
        return oneLine(resolveFields(q.el.label ?? "", project, { el: q.el.id, in: [...(at?.in ?? []), ...(at?.el ? [at.el] : []), q.el.id] }));
      case "rating":
        return ratingWords(fusedRating(all, q.el));
      case "device":
        return makerPart(deviceOf(project, q.el.device));
      case "place":
        return address(q.page, q.el.pos);
      case "panel":
        return panelPlaceOf(all, q.el)?.where ?? "";
    }
    return undefined;
  },
};

// ---------------------------------------------------------------------------
// The project, its sheets and its latest revision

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
const PROJECT: FieldKind = {
  kind: "project",
  group: "Project",
  things: () => PROJECT_FIELDS.map((f) => ({ ref: f.key, name: f.label })),
  read: (project, ref) => {
    const info = project.project as unknown as Record<string, string> | undefined;
    const key = info && (typeof info[ref] === "string" ? ref : Object.keys(info).find((k) => same(k, ref) && typeof info[k] === "string"));
    return key ? inCase(ref === key ? "" : ref, info[key]!) : undefined;
  },
};
/** A row of the panel's data or its build notes with something in it (v0.9 E954), by its name there. */
const PANEL: FieldKind = {
  kind: "panel",
  group: "Panel data",
  things: (project) => (project.pages ? panelRows(project as Project).filter((r) => r.value.trim()).map((r) => ({ ref: r.key, name: r.name })) : []),
  read: (project, ref) => {
    const rows = project.pages ? panelRows(project as Project) : [];
    return (rows.find((r) => r.key === ref) ?? rows.find((r) => same(r.name, ref)))?.value;
  },
};
/** The latest revision's other columns (v0.8 E335): `{rev:date}`, `{rev:by}`, `{rev:description}`. */
const REVISION: FieldKind = {
  kind: "rev",
  group: "Revision",
  things: (project) => (project.revisions ? [{ ref: "", name: "Latest revision" }, { ref: "date", name: "Revision date" }, { ref: "by", name: "Revision by" }, { ref: "description", name: "Revision description" }] : []),
  read: (project, ref) => {
    if (!project.revisions) return undefined;
    const last = project.revisions.at(-1);
    const col = { "": "rev", date: "date", by: "drawnBy", description: "description" }[ref.toLowerCase()] as "rev" | undefined;
    return col && inCase(ref, last?.[col] ?? "");
  },
};
/** The sheet a text's on, `{sheet}`, and how many there are, `{sheets}`. */
const sheetNumber = (project: FieldProject, at?: FieldPlace): string | undefined => {
  const page = at?.page ?? (at?.el && project.pages ? project.pages.find((pg) => pg.elements.some((e) => e.id === at.el)) : undefined);
  return page && String(page.number);
};
const sheetsIn = (project: FieldProject): Page[] => (project.pages ?? []).filter((p) => !p.surface);
const sheetCount = (project: FieldProject): string | undefined => project.pages && String(sheetsIn(project).length);

/** Any sheet (v0.9 E954), so *see sheet 12* follows it when the sheets move. */
const SHEET: FieldKind = {
  kind: "sheet",
  group: "Sheet",
  of: [{ key: "number", name: "Number", asIs: true }, { key: "title", name: "Title" }],
  things: (project) => sheetsIn(project).map((pg) => ({ ref: pg.id, name: `Sheet ${pg.number}`, ...(pg.title ? { says: resolveFields(pg.title, project, { page: pg }) } : {}) })),
  read: (project, ref, key, at) => {
    const pg = sheetsIn(project).find((x) => x.id === ref) ?? sheetsIn(project).find((x) => same(x.title, ref));
    if (!pg || at?.in?.includes(pg.id)) return undefined;
    return key === "number" ? String(pg.number) : resolveFields(pg.title, project, { page: pg, in: [...(at?.in ?? []), pg.id] });
  },
};

const KINDS: readonly FieldKind[] = [PROJECT, SHEET, REVISION, PANEL, PLANT, PART, SUPPLY, NETWORK, DEVICE];

// ---------------------------------------------------------------------------
// Reading them

/** What a code gives in the case it's asked for in: `.colour`, `.Colour`, `.COLOUR`. */
const inCase = (typed: string, said: string): string => (typed.length > 1 && typed === typed.toUpperCase() ? said.toUpperCase() : /^[A-Z]/.test(typed) ? said.charAt(0).toUpperCase() + said.slice(1) : said);
/** A code's thing and what of it: the words after its last dot, where they're one of its kind's. */
function partsOf(rest: string, of: readonly FieldOf[]): { ref: string; what: FieldOf; typed: string } | undefined {
  const dot = rest.lastIndexOf(".");
  const typed = dot < 0 ? "" : rest.slice(dot + 1);
  const what = typed ? of.find((f) => f.key && same(f.key, typed)) : undefined;
  if (what) return { ref: rest.slice(0, dot), what, typed };
  const all = of.find((f) => !f.key);
  return all && { ref: rest, what: all, typed: "" };
}
const CODE = /\{([a-z]+)(?::([^{}]*))?\}/g;
/** What one code gives, or nothing where it says nothing Ferrule knows. */
function readCode(project: FieldProject, word: string, rest: string | undefined, at?: FieldPlace): string | undefined {
  if (rest === undefined) return word === "sheets" ? sheetCount(project) : word === "sheet" ? sheetNumber(project, at) : word === "rev" ? REVISION.read(project, "", "") : undefined;
  const kind = KINDS.find((k) => k.kind === word);
  if (!kind || !rest) return undefined;
  if (!kind.of) return kind.read(project, rest, "", at);
  const got = partsOf(rest, kind.of);
  const said = got && kind.read(project, got.ref, got.what.key, at);
  return said === undefined || got!.what.asIs ? said : inCase(got!.typed, said);
}

/**
 * A text with its fields filled in. `at` says where it's drawn, for `{sheet}`; with nowhere (a project detail), it
 * stays as typed, as does any field whose plant, network or supply is gone.
 */
export function resolveFields(text: string, project: FieldProject, at?: FieldPlace): string {
  if (!text.includes("{")) return text;
  return text.replace(CODE, (whole, word: string, rest: string | undefined) => readCode(project, word, rest, at) ?? whole);
}

/** A thing codes can be of, as a list shows it (v0.9 E954). */
export interface CodeThing {
  kind: string;
  ref: string;
  name: string;
  /** More about it, faint after its name: a plant's description, a part's label. */
  says?: string;
  /** A conductor's colour code (v0.8 E348), for a swatch. */
  colour?: string;
  /** Its codes, a name each: one for a thing that's the whole of it, as a project's detail is. */
  codes: { code: string; name: string }[];
}
export interface CodeGroup {
  kind: string;
  group: string;
  things: CodeThing[];
}
const codeOf = (kind: string, ref: string, what = ""): string => `{${[kind, ref].filter(Boolean).join(":")}${what ? `.${what}` : ""}}`;
/**
 * Everything a text can say by a code (v0.8 E176, E335; v0.9 E954), kind by kind: the project's details, its sheets, its
 * latest revision, its panel's data, each plant, part, supply, network and device. Names alone: what one gives is read as
 * it's shown (`resolveFields`), as a trace of the wiring for each of some hundreds would be waited for.
 */
export function codeGroups(project: FieldProject): CodeGroup[] {
  return withElementIndex(project as Project, () =>
    KINDS.map((k) => ({
      kind: k.kind,
      group: k.group,
      things: [
        ...(k === SHEET && project.pages ? [["sheet", "This sheet"], ["sheets", "Sheet count"]].map(([ref, name]) => ({ kind: "", ref: ref!, name: name!, codes: [{ code: codeOf("", ref!), name: name! }] })) : []),
        ...k.things(project).map(({ of, ...t }): CodeThing => ({ kind: k.kind, ...t, codes: k.of ? k.of.filter((f) => !of || of.includes(f.key)).map((f) => ({ code: codeOf(k.kind, t.ref, f.key), name: f.name })) : [{ code: codeOf(k.kind, t.ref), name: t.name }] })),
      ],
    })).filter((g) => g.things.length),
  );
}
/** A code in capitals, so what it gives is: what's asked of a thing, or a project's detail. Any other stays as it is. */
export const inCapitals = (code: string): string => code.replace(/^(\{project:|\{[a-z]+:[^{}]*\.)([A-Za-z]+)\}$/, (_, a: string, b: string) => `${a}${b.toUpperCase()}}`);

/** The plant or the supplies a text's codes are of, as each is called in them: what a template takes with it. */
export function fieldRefs(text: string, word: "plant" | "supply"): string[] {
  const of = KINDS.find((k) => k.kind === word)!.of!;
  return [...text.matchAll(CODE)].flatMap((m) => (m[1] === word && m[2] ? (partsOf(m[2], of)?.ref ?? []) : []));
}

/**
 * A text with the things its codes are of swapped for others, by what each is called in a code: a template stamped for
 * another fan, in a project with supplies of its own; a copy of some parts, whose words are of the copies (v0.9 E954).
 */
export function remapFields(text: string, maps: Partial<Record<"plant" | "supply" | "part", ReadonlyMap<string, string>>>): string {
  if (!text.includes("{")) return text;
  return text.replace(CODE, (whole, word: string, rest: string | undefined) => {
    const map = maps[word as "plant"];
    const got = map && rest ? partsOf(rest, KINDS.find((k) => k.kind === word)!.of!) : undefined;
    const to = got && map!.get(got.ref);
    return to === undefined ? whole : `{${word}:${to}${got!.typed ? `.${got!.typed}` : ""}}`;
  });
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
