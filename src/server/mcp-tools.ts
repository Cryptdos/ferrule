/**
 * MCP tools (DESIGN.md §12). Each tool loads a project, calls the same core
 * operations as the UI, re-routes wires, saves, and reports back. Pages are
 * named by sheet number; elements and wires by id (get_page lists them).
 */
import { sheetCount } from "../core/panel";
import { gaSize, syncDoorDevices } from "../core/ga";
import { syncStripNumbers } from "../core/strips";
import { takeKept } from "../core/plantgrid";
import { deviceRows } from "../core/devicerows";
import type { Avoid } from "libavoid-js";
import { checkProject } from "../core/checks";
import { resolveFields } from "../core/fields";
import { arrowSaid } from "../core/linksaid";
import { AREA_UNITS, columnOf, type Vec } from "../core/geometry";
import type { Element, Page, ParamValue, Project, SupplySystem } from "../core/model";
import * as op from "../core/ops";
import { renumber } from "../core/renumber";
import { routePage } from "../core/routing";
import { billOfMaterials, cableSchedule, namedCables, ioSchedule, plantPointsSchedule, terminalSchedule, pointsSchedule } from "../core/schedules";
import { listSymbols, localGeometry } from "../core/symbols";
import { displayTag, elementTexts } from "../core/tags";
import { saveSectionTemplate, saveSheetTemplate, stampTemplate, type PlantMapping } from "../core/templates";
import { contactTable, masterOf, partnerOf } from "../core/xref";
import { deviceFigureLines, deviceOver, highestPole, loadFigureLines, loadText, noDrawText, overRating, overText, supplyFigureLines, supplyLoads, usesLoads } from "../core/supplyload";
import { advance, compile, describeAction, initialState, press, toggle, type Action, type Circuit, type SimState } from "../core/sim";
import { findThing, parseQuickEntry, pointRef, things } from "../core/points";
import { happened, logicSaid, neverSaid } from "../core/logicask";
import { askNever, changeNever, dropNever } from "../core/logicops";
import { askedNamed, neverRead, readLogic, refNamed } from "../core/logicread";
import { settleProject } from "../core/elementindex";
import { setNumberingLock } from "../core/locks";
import { networkSchedule } from "../core/addresses";
import { legWire } from "../core/wires";
import { POINT_FORMS, POINT_ROLES, WIRE_ROWS, type WireRow, type PinRole, type Condition, type Controller, type IoPoint, type ModuleType, type PinInfo, type PlantItem, type PointForm } from "../core/model";
import { addModuleFromDevice, placeModulesOnGa, saveModuleDevice, addController, addModule, addSpareSlot, deleteController, generateModule, moveSlot, removeSlot, updateController, updateModule } from "../core/controllers";
import { MODULE_TYPES, modulesOf, controllerById, controllerTag, defaultPattern, moduleTypeName, pointLabel, slotAddress, viewsOf, type ModulePattern } from "../core/modules";
import type { Library, Storage } from "./storage";

export interface ToolContext {
  storage: Storage;
  library?: Library;
  avoid: () => Promise<Avoid | null>;
  /** Render a PDF of the project; returns where it was saved. */
  exportPdf?: (projectId: string) => Promise<string>;
  /** PNG of one sheet, for Claude to look at. */
  viewPage?: (projectId: string, pageNumber: number) => Promise<Uint8Array>;
}

export type Content = { type: "text"; text: string } | { type: "image"; data: string; mimeType: string };

interface Tool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run(args: Record<string, unknown>, ctx: ToolContext): Promise<Content[] | string | object>;
}

// ---------------------------------------------------------------------------
// Argument helpers

class ArgError extends Error {}

const str = (a: Record<string, unknown>, k: string, required = true): string => {
  const v = a[k];
  if (typeof v === "string" && v) return v;
  if (required) throw new ArgError(`"${k}" is required`);
  return "";
};
const num = (a: Record<string, unknown>, k: string, fallback?: number): number => {
  const v = a[k];
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (fallback !== undefined) return fallback;
  throw new ArgError(`"${k}" must be a number`);
};
const strs = (a: Record<string, unknown>, k: string): string[] => {
  const v = a[k];
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string") return [v];
  throw new ArgError(`"${k}" must be a list`);
};

function pageByNumber(p: Project, n: unknown): Page {
  const page = p.pages[(typeof n === "number" ? n : Number(n)) - 1];
  // Sheets are 1 to the sheet count; the panel's surfaces (v0.9 E1) follow, numbered on from the last sheet.
  if (!page) throw new ArgError(`No sheet ${String(n)} (the project has ${sheetCount(p)} sheets and ${p.pages.length - sheetCount(p)} surfaces)`);
  return page;
}

function pageOfElement(p: Project, id: string): Page {
  const page = p.pages.find((pg) => pg.elements.some((e) => e.id === id) || pg.segments.some((s) => s.id === id));
  if (!page) throw new ArgError(`No element or wire "${id}"`);
  return page;
}

/** Conditions given as [{thing: "R3-12", on: true}] or [{ref, on}]: things by tag, points as "SF-01 Running". */
function conditionsArg(p: Project, v: unknown): Condition[] {
  const list = things(p);
  return (Array.isArray(v) ? v : []).map((raw) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    const name = String(o.thing ?? o.ref ?? "");
    const t = findThing(p, name, list);
    if (!t) throw new ArgError(`Nothing called "${name}": name a coil, contact, lamp or switch by tag, or a point as "<plant tag> <point>"`);
    return { ref: t.ref, on: o.on !== false };
  });
}

/** The forms, stored value and name, for tool descriptions (v0.6 E25): "contact (Volt-free contact → DI)". */
const FORMS_TEXT = POINT_FORMS.map((f) => `${f.value} (${f.label}${f.side ? ` → ${f.side}` : ""})`).join(", ");
/** The roles each form offers (v0.6 E27), for tool descriptions. */
const ROLES_TEXT = POINT_FORMS.filter((f) => POINT_ROLES[f.value].length)
  .map((f) => `${f.value}: ${POINT_ROLES[f.value].map((r) => r.role).join("/")}`)
  .join("; ");

/** Terminal roles given to a point or a pattern (v0.6 E27): {key: role}, each a role its form offers. */
function rolesArg(v: unknown, form: PointForm, keys: string[], what: string): Record<string, PinRole> | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "object") throw new ArgError(`${what}'s roles are an object: {terminal: role}`);
  const offered = POINT_ROLES[form].map((r) => r.role as string);
  const out: Record<string, PinRole> = {};
  for (const [k, r] of Object.entries(v as Record<string, unknown>)) {
    if (!keys.includes(k)) throw new ArgError(`${what} has no terminal ${k}`);
    if (typeof r !== "string" || !offered.includes(r)) throw new ArgError(`${what}: ${String(r)} isn't a role of ${form}${offered.length ? ` (${offered.join(", ")})` : " (it has none)"}`);
    out[k] = r as PinRole;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Points given to add_plant: [{name, form, pins, roles?, follows?, join?, delay?, delayFor?}]. */
function pointsArg(p: Project, v: unknown, own?: { id: string; points: IoPoint[] }): IoPoint[] {
  const forms = new Set(POINT_FORMS.map((f) => f.value));
  return (Array.isArray(v) ? v : []).map((raw) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    const form = String(o.form ?? "contact") as PointForm;
    if (!forms.has(form)) throw new ArgError(`Point form must be one of ${[...forms].join(", ")}`);
    const pt: IoPoint = { name: String(o.name ?? ""), form, pins: Array.isArray(o.pins) ? o.pins.map(String) : [] };
    const roles = rolesArg(o.roles, form, pt.pins, `Point ${pt.name}`);
    if (roles) pt.roles = roles;
    if (typeof o.label === "string" && o.label.trim()) pt.label = o.label.trim();
    if (Array.isArray(o.follows) && o.follows.length) {
      // A point of the same device can be named by its name alone.
      const list = (o.follows as Record<string, unknown>[]).map((f) => {
        const name = String(f.thing ?? f.ref ?? "");
        if (own && !name.includes(" ") && !name.startsWith("plant:")) {
          const mine = (Array.isArray(v) ? v : []).some((x) => (x as Record<string, unknown>)?.name === name) || own.points.some((x) => x.name === name);
          if (mine) return { ref: pointRef(own.id, name), on: f.on !== false };
        }
        return conditionsArg(p, [f])[0]!;
      });
      pt.follows = list;
      if (o.join === "or") pt.join = "or";
      if (typeof o.delay === "number") pt.delay = o.delay;
      if (o.delayFor === "off" || o.delayFor === "both") pt.delayFor = o.delayFor;
    }
    return pt;
  });
}

/** What's never to be, and is, just now, in words (for simulate's report; v0.9 E870). */
function comeTrue(c: Circuit, s: SimState, p: Project): { happened?: string[] } {
  const bad = happened(p, c, s).map((n) => neverSaid(p, n));
  return bad.length ? { happened: bad } : {};
}

function plantByRef(p: Project, ref: string) {
  const item = p.plant.find((x) => x.id === ref) ?? p.plant.find((x) => x.tag === ref);
  if (!item) throw new ArgError(`No plant item "${ref}"`);
  return item;
}

// ---------------------------------------------------------------------------
// Descriptions returned to Claude

function describeElement(p: Project, page: Page, el: Element) {
  const g = localGeometry(el, elementTexts(el, p));
  const master = masterOf(p, el);
  const partner = partnerOf(p, el);
  return {
    id: el.id,
    symbol: el.symbol,
    tag: displayTag(el, p),
    // A link end with nothing typed says what its wire lands on (v0.9 E860).
    label: arrowSaid(p, el)?.text || resolveFields(el.label, p) || undefined,
    pos: el.pos,
    column: columnOf(el.pos[0]),
    rot: el.rot || undefined,
    zone: page.boundaryY !== null ? el.zone : undefined,
    params: Object.keys(el.params).length ? el.params : undefined,
    terminals:
      g.terminals.length > 12
        ? `${g.terminals.length} taps (0–${g.terminals.length - 1}) along its length`
        : g.terminals.map((t) => ({ name: t.name, at: [el.pos[0] + t.at[0], el.pos[1] + t.at[1]] })),
    coil: master ? master.el.id : undefined,
    contacts: el.links.length && !master && !partner ? contactTable(p, el) : undefined,
    pairedWith: partner ? partner.el.id : undefined,
  };
}

function describePage(p: Project, page: Page) {
  const wireNo = new Map(p.conductors.map((c) => [c.id, c.number]));
  const name = (ref: [string, string]) => {
    const el = page.elements.find((e) => e.id === ref[0]);
    return el ? `${displayTag(el, p) || el.symbol}:${ref[1]}` : ref.join(":");
  };
  return {
    sheet: page.number,
    title: resolveFields(page.title, p),
    boundaryY: page.boundaryY,
    sections: page.sections.map((s) => ({ id: s.id, label: resolveFields(s.label, p), rect: s.rect })),
    elements: page.elements.filter((e) => e.symbol !== "junction").map((e) => describeElement(p, page, e)),
    junctions: page.elements.filter((e) => e.symbol === "junction").map((e) => ({ id: e.id, pos: e.pos })),
    wires: page.segments.map((s) => ({
      id: s.id,
      from: s.from,
      to: s.to,
      between: `${name(s.from)} → ${name(s.to)}`,
      number: wireNo.get(s.conductor) || undefined,
      colour: s.colour,
      route: s.route === "manual" ? "manual" : undefined,
    })),
  };
}

function projectInfo(p: Project) {
  return {
    id: p.id,
    details: p.project,
    sheets: p.pages.map((pg) => ({
      sheet: pg.number,
      title: resolveFields(pg.title, p),
      elements: pg.elements.length,
      wires: pg.segments.length,
    })),
    plant: p.plant.filter((x) => !x.module).map((x) => ({ id: x.id, tag: x.tag, description: x.description, terminals: x.terminals })),
    controllers: (p.controllers ?? []).map((c) => describeController(p, c)),
    templates: p.templates.map((t) => ({ id: t.id, name: t.name, kind: t.kind, plant: t.plant.map((x) => x.tag) })),
    revisions: p.revisions.map((r) => ({ rev: r.rev, date: r.date, drawnBy: r.drawnBy, description: r.description, status: r.status })),
  };
}

/** A controller and its rail: each slot's address, and each module's tag, type, points and where it's drawn. */
function describeController(p: Project, c: Controller) {
  return {
    id: c.id,
    tag: controllerTag(p, c),
    description: c.description,
    prefix: c.prefix,
    slots: c.slots.map((s, i) => {
      const item = s.module ? p.plant.find((x) => x.id === s.module) : undefined;
      if (!item?.module) return { slot: i, address: slotAddress(p, c, i), spare: true };
      return {
        slot: i,
        address: slotAddress(p, c, i),
        module: item.id,
        tag: item.tag || `${item.prefix || "A"}?`,
        type: moduleTypeName(item.module),
        device: (item.device ? p.devices?.find((d) => d.id === item.device)?.name : undefined) ?? null,
        drawn: viewsOf(p, item.id).map((v) => v.address),
        points: (item.points ?? []).map((pt) => ({
          name: pt.name,
          ref: pointLabel(p, item, pt),
          form: pt.form,
          pins: pt.pins.map((t) => (item.pins?.[t]?.id ? `${t} (${item.pins[t]!.id})` : t)),
          ...(pt.label ? { label: pt.label } : {}),
        })),
      };
    }),
  };
}

function controllerByRef(p: Project, ref: string): Controller {
  const list = p.controllers ?? [];
  const c = list.find((x) => x.id === ref) ?? list.find((x) => controllerTag(p, x) === ref) ?? list.find((x) => x.description === ref);
  if (!c) throw new ArgError(`No controller "${ref}"`);
  return c;
}

function patternArg(type: ModuleType, channels: number | undefined, v: unknown): ModulePattern {
  const base = defaultPattern(type, channels ?? 8);
  if (!v || typeof v !== "object") return base;
  const o = v as Record<string, unknown>;
  const n = (k: string) => (typeof o[k] === "number" ? (o[k] as number) : undefined);
  const forms = new Set(POINT_FORMS.map((f) => f.value));
  if (o.form !== undefined && !forms.has(o.form as PointForm)) throw new ArgError(`Pattern form must be one of ${[...forms].join(", ")}`);
  return {
    ...base,
    ...(n("channels") !== undefined ? { channels: n("channels")! } : {}),
    ...(typeof o.ids === "string" ? { ids: o.ids } : {}),
    ...(n("first") !== undefined ? { first: n("first")! } : {}),
    ...(typeof o.group === "string" ? { group: o.group } : {}),
    ...(n("start") !== undefined ? { start: n("start")! } : {}),
    ...(typeof o.shared === "string" ? { shared: o.shared } : {}),
    ...(n("shareBy") !== undefined ? { shareBy: n("shareBy")! } : {}),
    ...(o.form !== undefined ? { form: o.form as PointForm } : {}),
    ...(o.universal === "in" || o.universal === "io" ? { universal: o.universal } : {}),
    ...(o.roles !== undefined
      ? { roles: rolesArg(o.roles, (o.form as PointForm | undefined) ?? base.form, (typeof o.ids === "string" ? o.ids : base.ids).split(/\s+/).filter((x) => x && x !== "-"), "The pattern") }
      : {}),
  };
}

/** Edit a project: run the change, re-route the sheets it touched, save. */
async function edit<T>(ctx: ToolContext, projectId: string, fn: (p: Project) => T): Promise<T> {
  const avoid = await ctx.avoid();
  return ctx.storage.edit(projectId, (p) => {
    const before = new Map(p.pages.map((pg) => [pg.id, JSON.stringify([pg.elements, pg.segments])]));
    const out = fn(p);
    // What was typed in Equipment and kept, right now that this is done (v0.9 E826).
    takeKept(p);
    for (const pg of p.pages) {
      if (before.get(pg.id) !== JSON.stringify([pg.elements, pg.segments])) routePage(avoid, pg);
    }
    op.settleWires(p);
    // A strip's numbers follow the schematic (v0.9 E397): one gone comes off its connection.
    syncStripNumbers(p);
    syncDoorDevices(p);
    op.titleModuleViews(p);
    return out;
  });
}

// ---------------------------------------------------------------------------
// Schemas

const project = { type: "string", description: "Project id (see list_projects)" };
const sheet = { type: "integer", description: "Sheet number, 1-based" };
const xy = {
  x: { type: "number", description: `Grid units across, 0–${AREA_UNITS.w} (2 units per column; column = floor(x/2)+1)` },
  y: { type: "number", description: `Grid units down, 0–${AREA_UNITS.h}` },
};
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});

export const TOOLS: Tool[] = [
  {
    name: "list_projects",
    description: "List the projects in Ferrule's projects folder.",
    inputSchema: obj({}),
    run: async (_a, ctx) => ctx.storage.list(),
  },
  {
    name: "create_project",
    description:
      "Create a new project with one empty sheet from its file name, kept exactly as given (capitals and spaces too; none of \\ / : * ? \" < > |). A name already in the projects folder is refused: names are compared as file names, so 'CP 01' and 'cp-01' are the same. Its title and the rest of the title block are set with update_project_info. Returns its id.",
    inputSchema: obj({ name: { type: "string", description: "The file name, without .ferrule" } }, ["name"]),
    run: async (a, ctx) => {
      const p = await ctx.storage.create(str(a, "name"));
      return { id: p.id, file: `${ctx.storage.fileName(p.id)}.ferrule` };
    },
  },
  {
    name: "project_info",
    description: "Title block details, sheets, plant, templates and revisions of a project.",
    inputSchema: obj({ project }, ["project"]),
    run: async (a, ctx) => projectInfo(await ctx.storage.load(str(a, "project"))),
  },
  {
    name: "update_project_info",
    description:
      "Set title block fields: title, panelName, client, jobNo, drawingNo, drawnBy, drawnDate, checkedBy, checkedDate. lockNumbering turns Lock numbering on (every tag, terminal number and wire number that exists is kept through Renumber; noted at the latest revision's issue) or off (each item as it was, releases cleared).",
    inputSchema: obj(
      {
        project,
        fields: { type: "object", additionalProperties: { type: "string" } },
        lockNumbering: { type: "boolean" },
      },
      ["project"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        if (a.fields && typeof a.fields === "object") op.updateProjectInfo(p, a.fields as Record<string, string>);
        if (typeof a.lockNumbering === "boolean") setNumberingLock(p, a.lockNumbering);
        return { ...projectInfo(p).details, ...(p.numberingLock ? { numberingLockedAt: p.numberingLock.at || "(no issue)" } : {}) };
      }),
  },
  {
    name: "list_symbols",
    description:
      "The symbol library: ids, settings (params) and terminal names. Symbols are drawn vertical by default (current flows top to bottom); rot 90/180/270 turns them clockwise, except parts that sit in a drop (contacts, coils, switches, protection, lamps, transformer, motor, connector block), which don't turn.",
    inputSchema: obj({}),
    run: async () =>
      listSymbols()
        .filter((s) => s.id !== "junction" && s.id !== "link")
        .map((s) => {
          const el: Element = {
            id: "x",
            symbol: s.id,
            tag: "",
            label: "",
            pos: [0, 0],
            rot: 0,
            zone: "internal",
            params: Object.fromEntries(s.params.map((p) => [p.key, p.default])),
            links: [],
          };
          const terms =
            s.id === "plant-view"
              ? "the plant's ticked terminals, along the top"
              : s.id === "busbar" || s.id === "rail"
                ? "taps '0'…'length' along it"
                : localGeometry(el, "").terminals.map((t) => `${t.name}@${t.at.join(",")}`);
          return {
            id: s.id,
            name: s.name,
            group: s.group,
            params: s.params.map((p) => ({
              key: p.key,
              type: p.type,
              default: p.default,
              options: p.options?.map((o) => o.value),
              min: p.min,
              max: p.max,
            })),
            terminals: terms,
          };
        }),
  },
  {
    name: "get_page",
    description: "Everything on a sheet: elements (with terminal positions), wires, sections and the panel boundary.",
    inputSchema: obj({ project, sheet }, ["project", "sheet"]),
    run: async (a, ctx) => {
      const p = await ctx.storage.load(str(a, "project"));
      return describePage(p, pageByNumber(p, a.sheet));
    },
  },
  {
    name: "view_page",
    description: "A picture of a sheet as it prints, to check layout. Needs Edge or Chrome on this machine.",
    inputSchema: obj({ project, sheet }, ["project", "sheet"]),
    run: async (a, ctx) => {
      if (!ctx.viewPage) throw new ArgError("Viewing pages isn't available here");
      const p = await ctx.storage.load(str(a, "project"));
      const page = pageByNumber(p, a.sheet);
      const png = await ctx.viewPage(p.id, page.number);
      return [
        { type: "image", data: Buffer.from(png).toString("base64"), mimeType: "image/png" },
        { type: "text", text: page.surface ? `Surface ${page.title} (${page.number})` : `Sheet ${page.number} of ${sheetCount(p)}: ${resolveFields(page.title, p)}` },
      ];
    },
  },
  {
    name: "add_page",
    description:
      "Add a sheet (after a given sheet, or at the end). Optionally with a panel boundary at height boundaryY. layout: true makes a layout sheet (v0.9 E119), for annotations (notes, a revision list, a symbol legend) and views and details of the panel (place_view).",
    inputSchema: obj({ project, title: { type: "string" }, after: sheet, boundaryY: { type: "number" }, layout: { type: "boolean" } }, ["project"]),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const after = a.after !== undefined ? pageByNumber(p, a.after).id : undefined;
        const page = a.layout === true ? op.addLayoutSheet(p, str(a, "title", false) || undefined, after) : op.addPage(p, str(a, "title", false), after);
        if (typeof a.boundaryY === "number") op.setBoundary(p, page.id, a.boundaryY);
        return { sheet: page.number };
      }),
  },
  {
    name: "set_panel",
    description:
      "Set the panel's size (v0.9 E85), mm, inside: width, height and depth, each left as it is where it isn't given. A panel is one box, and its surfaces are always there, laid out at true size apart from the sheets: its door, the door's inside, its left side, its backplate (or one a compartment), its right side, its top and its bottom, and each internal wall's faces. Gives each surface's sheet number (for the other tools: after every sheet's, and never printed), name and size; place_view puts a view of one on a layout sheet.",
    inputSchema: obj({ project, width: { type: "number" }, height: { type: "number" }, depth: { type: "number" } }, ["project"]),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        op.ensurePanel(p);
        const n = (v: unknown) => (typeof v === "number" ? v : undefined);
        if (a.width !== undefined || a.height !== undefined || a.depth !== undefined) op.setPanelSize(p, { w: n(a.width), h: n(a.height), d: n(a.depth) });
        return { panel: p.panel, surfaces: p.pages.filter((s) => s.surface && s.ga).map((s) => ({ sheet: s.number, title: s.title, ...gaSize(p, s) })) };
      }),
  },
  {
    name: "place_view",
    description: "Place a view of a whole surface (v0.9 E1) on a layout sheet (add_page layout: true, or update_page type layout, makes one), its top left at x, y (paper mm from the sheet's layout origin; 0, 0 by default, where a layout sheet drew its layout), at the surface's own scale.",
    inputSchema: obj({ project, sheet, surface: sheet, x: { type: "number" }, y: { type: "number" } }, ["project", "sheet", "surface"]),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const v = op.placeView(p, pageByNumber(p, a.sheet).id, pageByNumber(p, a.surface).id, [typeof a.x === "number" ? a.x : 0, typeof a.y === "number" ? a.y : 0]);
        return { id: v.id, w: v.w, h: v.h };
      }),
  },
  {
    name: "update_page",
    description:
      "Rename a sheet, move it, set/remove its panel boundary (boundaryY: null removes it), or set its type: schematic, or layout (v0.9 E119: annotations, and views and details of the panel's surfaces, which set_panel lists; nothing drawn on it).",
    inputSchema: obj(
      { project, sheet, title: { type: "string" }, moveTo: sheet, boundaryY: { type: ["number", "null"] }, type: { type: "string", enum: ["schematic", "layout"] } },
      ["project", "sheet"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const page = pageByNumber(p, a.sheet);
        if (typeof a.title === "string") op.renamePage(p, page.id, a.title);
        if ("boundaryY" in a) op.setBoundary(p, page.id, typeof a.boundaryY === "number" ? a.boundaryY : null);
        if (typeof a.moveTo === "number") op.movePage(p, page.id, a.moveTo - 1);
        if (a.type === "schematic" || a.type === "layout") op.setPageType(p, page.id, a.type);
        return { sheet: page.number, title: page.title, boundaryY: page.boundaryY };
      }),
  },
  {
    name: "delete_page",
    description: "Delete a sheet and everything on it.",
    inputSchema: obj({ project, sheet }, ["project", "sheet"]),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        op.deletePage(p, pageByNumber(p, a.sheet).id);
        return { sheets: sheetCount(p) };
      }),
  },
  {
    name: "add_element",
    description:
      "Place a symbol on a sheet. Leave tag empty: renumber generates it. Returns its id and terminal positions. Labels may contain short codes, each giving what it is now: {plant:SF-01.tag}, {supply:UPS UL.colour} (.COLOUR for capitals), {part:F2-14.label}, {sheet}, {project:title}; a thing by its id or its name.",
    inputSchema: obj(
      {
        project,
        sheet,
        symbol: { type: "string", description: "Symbol id from list_symbols" },
        ...xy,
        rot: { type: "integer", enum: [0, 90, 180, 270] },
        label: { type: "string" },
        tag: { type: "string" },
        params: { type: "object", additionalProperties: { type: ["string", "number", "boolean"] } },
      },
      ["project", "sheet", "symbol", "x", "y"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const page = pageByNumber(p, a.sheet);
        if (str(a, "symbol") === "link") throw new ArgError("A link end isn't placed: it's the end of a wire. Use connect with {x, y} on bare paper for that end");
        const el = op.addElement(p, page.id, str(a, "symbol"), [num(a, "x"), num(a, "y")], {
          rot: [0, 90, 180, 270].includes(a.rot as number) ? (a.rot as 0) : 0,
          label: str(a, "label", false),
          tag: str(a, "tag", false),
          params: (a.params as Record<string, ParamValue>) ?? {},
        });
        return describeElement(p, page, el);
      }),
  },
  {
    name: "update_element",
    description:
      "Change an element's label, rotation or settings (params). A part's tag is never written: Renumber gives it, its letters and its sheet-column, as in the editor (R53). Set params.locked true to keep its tag on renumber.",
    inputSchema: obj(
      {
        project,
        id: { type: "string" },
        label: { type: "string" },
        tag: { type: "string" },
        rot: { type: "integer", enum: [0, 90, 180, 270] },
        params: { type: "object", additionalProperties: { type: ["string", "number", "boolean"] } },
      },
      ["project", "id"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const id = str(a, "id");
        const page = pageOfElement(p, id);
        // MCP follows the editor (v0.9 E301, ruled 22 Dec 2026): a part's tag is Renumber's to give, so it's refused here
        // with the editor's reason, as no one can type it.
        if (typeof a.tag === "string") throw new op.OpError("A part's tag isn't written: it's given by Renumber, its letters and its sheet-column (R53). Tag fixed keeps it as it is");
        op.updateElement(p, page.id, id, {
          label: typeof a.label === "string" ? a.label : undefined,
          rot: [0, 90, 180, 270].includes(a.rot as number) ? (a.rot as 0) : undefined,
          params: (a.params as Record<string, ParamValue>) ?? undefined,
        });
        return describeElement(p, page, page.elements.find((e) => e.id === id)!);
      }),
  },
  {
    name: "move_element",
    description: "Move elements: either by dx/dy, or one element to x/y. Wires follow.",
    inputSchema: obj(
      {
        project,
        ids: { type: "array", items: { type: "string" } },
        dx: { type: "number" },
        dy: { type: "number" },
        ...xy,
      },
      ["project", "ids"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const ids = strs(a, "ids");
        const page = pageOfElement(p, ids[0]!);
        let d: Vec = [num(a, "dx", 0), num(a, "dy", 0)];
        if (typeof a.x === "number" && typeof a.y === "number") {
          const el = page.elements.find((e) => e.id === ids[0])!;
          d = [a.x - el.pos[0], a.y - el.pos[1]];
        }
        op.moveElements(p, page.id, ids, d);
        return ids.map((id) => ({ id, pos: page.elements.find((e) => e.id === id)?.pos }));
      }),
  },
  {
    name: "delete_element",
    description: "Delete elements (and their wires), wires, or section boxes, by id.",
    inputSchema: obj({ project, ids: { type: "array", items: { type: "string" } } }, ["project", "ids"]),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const ids = strs(a, "ids");
        for (const pg of p.pages) {
          const els = pg.elements.filter((e) => ids.includes(e.id)).map((e) => e.id);
          const segs = pg.segments.filter((s) => ids.includes(s.id)).map((s) => s.id);
          const secs = pg.sections.filter((s) => ids.includes(s.id)).map((s) => s.id);
          if (secs.length) op.deleteSections(p, pg.id, secs);
          if (segs.length) op.deleteSegments(p, pg.id, segs);
          if (els.length) op.deleteElements(p, pg.id, els);
        }
        return { deleted: ids.length };
      }),
  },
  {
    name: "connect",
    description:
      "Wire two ends together on a sheet. Each end is {element, terminal} (distribution blocks and power rails: terminal is the tap offset along the bar, e.g. '30'), {wire, x, y} to tee into an existing wire at that grid point, or {x, y} on bare paper: a link end, where the wire carries on to another sheet. A 'to' end on bare paper is a source (the wire leaves here); a 'from' end a destination (it arrives here). A bare end can take a label, and link (a source link end's id, for a destination drawn to carry it on). Pair link ends afterwards with link. Routing is automatic; the result names any link end made.",
    inputSchema: obj(
      {
        project,
        sheet,
        from: { type: "object", description: "{element, terminal}, {wire, x, y}, or {x, y, label?, link?} on bare paper (a destination link end)" },
        to: { type: "object", description: "{element, terminal}, {wire, x, y}, or {x, y, label?} on bare paper (a source link end)" },
      },
      ["project", "sheet", "from", "to"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const page = pageByNumber(p, a.sheet);
        const end = (v: unknown): op.WireEnd => {
          const o = (v ?? {}) as Record<string, unknown>;
          if (typeof o.element === "string") return { terminal: [o.element, String(o.terminal ?? "")] };
          if (typeof o.wire === "string") return { wire: o.wire, at: [num(o, "x"), num(o, "y")] };
          if (typeof o.x === "number" && typeof o.y === "number")
            return { free: [o.x, o.y], ...(typeof o.label === "string" ? { label: o.label } : {}), ...(typeof o.link === "string" ? { linkTo: o.link } : {}) };
          throw new ArgError("Each end needs {element, terminal}, {wire, x, y} or {x, y}");
        };
        const seg = op.wire(p, page.id, end(a.from), end(a.to));
        const made = [seg.from, seg.to].map(([id]) => page.elements.find((e) => e.id === id)).find((e) => e?.symbol === "link");
        return { wire: seg.id, conductor: seg.conductor, ...(made ? { linkEnd: made.id } : {}) };
      }),
  },
  {
    name: "disconnect",
    description: "Remove wires by id.",
    inputSchema: obj({ project, wires: { type: "array", items: { type: "string" } } }, ["project", "wires"]),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const ids = strs(a, "wires");
        for (const pg of p.pages) {
          const mine = pg.segments.filter((s) => ids.includes(s.id)).map((s) => s.id);
          if (mine.length) op.deleteSegments(p, pg.id, mine);
        }
        return { removed: ids.length };
      }),
  },
  {
    name: "link",
    description:
      "Link a contact (NO/NC/changeover/timer contact, or contactor main contacts) to the coil that drives it, or pair two link ends (the bare ends of wires that carry on to another sheet: link_end and other). coil/other null unlinks. Or put a lamp in a push button whose device is Illuminated (lamp and button): one part with the button's tag; button null takes it out. A link end's partner becomes the other of the pair: one source, one destination.",
    inputSchema: obj(
      {
        project,
        contact: { type: "string" },
        coil: { type: ["string", "null"] },
        link_end: { type: "string" },
        other: { type: ["string", "null"] },
        lamp: { type: "string" },
        button: { type: ["string", "null"] },
      },
      ["project"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        if (typeof a.contact === "string") op.linkContact(p, a.contact, typeof a.coil === "string" ? a.coil : null);
        else if (typeof a.link_end === "string") op.pairLinkEnds(p, a.link_end, typeof a.other === "string" ? a.other : null);
        else if (typeof a.lamp === "string") op.tieLamp(p, a.lamp, typeof a.button === "string" ? a.button : null);
        else throw new ArgError("Give contact (+ coil), link_end (+ other) or lamp (+ button)");
        return { ok: true };
      }),
  },
  {
    name: "add_plant",
    description:
      "Define a plant item (field equipment) with all its terminals, or update one (give its tag or id as 'plant').",
    inputSchema: obj(
      {
        project,
        plant: { type: "string", description: "Existing plant tag or id, to update" },
        tag: { type: "string", description: "Fixed tag (locked). Leave out to let Renumber tag it as prefix + sheet-column of its first view, e.g. SEF-3-13" },
        prefix: { type: "string", description: "Tag prefix: its letters, typed (v0.9 E288: no classes to pick), e.g. SEF, AHU, DPS. No default: with no prefix and no tag it stays ? and Check says so" },
        description: { type: "string" },
        terminals: { type: "array", items: { type: "string" }, description: "Terminal numbers, in the order they're drawn: whole numbers ('1', '11'). A name given ('L', 'COM') becomes the terminal's id, on a number counted on from the highest, and points, roles and pins may name it so; wires can name it by id where only one shown terminal has it" },
        power: { type: "string", enum: ["none", "others", "panel"], description: "Its power (v0.8 E112): none; others (its supply isn't on these drawings: a POWER BY OTHERS break on its view); panel (from the panel: its Power section is the points named in powerPoints, the rest its Controls; each section is drawn once, on a view showing both or one, see place_plant_view's shows)" },
        powerPoints: { type: "array", items: { type: "string" }, description: "With power 'panel': the names of its Power input, Power output and Through points that are its Power section" },
        quick: {
          type: "string",
          description:
            "Terminals and points in one line, as in the Terminals window: 'Mains: L N E | Run: 1 2 | Running: C NO NC'. A name typed is a terminal's id, on a number counted on from the highest; a whole number is the terminal's number, with no id. Forms are guessed from the ids (C/NO/NC a contact, L/N a supply in, ENABLE/START/RUN a powered input); set them with points. It may end with settings in square brackets: '[hide numbers]' ticks Hide terminal numbers (effective once every terminal has an id), and leaving it off unticks it; brackets at the end are never terminals. A terminal may carry its role after '=' (v0.9 E340): 'Enable: Sig=Signal Ret=Return | Fault: C=Common NO=NO', the role one word in any case (Signal, Return, Common, NO, NC, Input, Line, Neutral, Earth, +V, 0V, In, Out); a run with any '=' sets its point's roles as written, one with none keeps the roles it had, and a role its point's form hasn't is refused, saying why. Replaces terminals",
        },
        points: {
          type: "array",
          items: { type: "object" },
          description:
            `Its signals (controller.md §3), replacing any it had: [{name, form, pins, roles?, follows?, join?, delay?, delayFor?}]. form, named from the plant's side with the controller channel it needs: ${FORMS_TEXT}. roles says what each of its pins does, {pin: role}, set by hand (nothing is guessed; a pin with no role does nothing in Simulate): ${ROLES_TEXT}. A point with no return pin returns on its device's plant common (pins {pin: {common: true}}). An output (contact, powered-out, analogue-out, supply-out) is clicked in simulation unless it follows up to two conditions [{thing, on}] (thing: a coil/contact/lamp/switch tag, '<plant tag> <point>', or one of this device's own point names), joined by join 'and'/'or', after delay seconds; the delay holds back its coming on, or delayFor 'off' its going off, or 'both'. An analogue point is simulated as present or not. A supply out is wired to the blocks or rails it feeds, like anything else.`,
        },
        pins: { type: "object", description: "Each terminal's id and group, by its number: {'61': {id: 'C', group: 'R1'}}. The id is what's read at the terminal (L, N, COM, Y1); several terminals can share one. common: true makes a pin a plant common: the return of the device's points with no return pin of their own, every plant common on it linked inside it. shownAs ('ethernet', 'usb-a', 'usb-b', 'usb-micro-b', 'usb-c') draws the pin as that port's symbol in place of its box and number; its wires are ordinary wires" },
        info: { type: "string", description: "More lines under the box: model, rating, supply…" },
      },
      ["project"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const existing = typeof a.plant === "string" ? plantByRef(p, a.plant) : undefined;
        const quick = typeof a.quick === "string" ? parseQuickEntry(a.quick, existing) : undefined;
        const terminals = quick?.terminals ?? (Array.isArray(a.terminals) ? a.terminals.map(String) : undefined);
        const pins = a.pins && typeof a.pins === "object" ? (a.pins as Record<string, PinInfo>) : quick?.pins;
        const info = typeof a.info === "string" ? a.info : undefined;
        const prefix = typeof a.prefix === "string" ? a.prefix : undefined;
        const power = a.power === "none" || a.power === "others" || a.power === "panel" ? a.power : undefined;
        const powerPoints = Array.isArray(a.powerPoints) ? a.powerPoints.filter((x): x is string => typeof x === "string") : undefined;
        if (typeof a.plant === "string") {
          const item = plantByRef(p, a.plant);
          const points = Array.isArray(a.points) ? pointsArg(p, a.points, { id: item.id, points: item.points ?? [] }) : quick?.points;
          op.updatePlant(p, item.id, {
            tag: typeof a.tag === "string" ? a.tag : undefined,
            description: typeof a.description === "string" ? a.description : undefined,
            terminals,
            points,
            pins,
            info,
            prefix,
            power,
            powerPoints,
          });
          return item;
        }
        const item = op.addPlant(p, typeof a.tag === "string" ? a.tag : "", str(a, "description", false), terminals ?? [], {
          points: quick?.points,
          pins,
          info,
          prefix,
          ...(power && power !== "none" ? { power } : {}),
        });
        if (Array.isArray(a.points)) op.updatePlant(p, item.id, { points: pointsArg(p, a.points, { id: item.id, points: [] }) });
        // Its power points name its points, so they're ticked once its points are set.
        if (powerPoints) op.updatePlant(p, item.id, { powerPoints });
        if (item.tag) item.locked = true;
        return item;
      }),
  },
  {
    name: "controller",
    description:
      "Controllers (controller.md §4): an outstation or PLC is its modules in rail order, with any spare slots. With no other arguments, lists them (each module's tag, type, points as A3-23:DI2, and where it's drawn). Give description to add one (a controller and its modules are always A, v0.9 E288); give 'controller' (id, tag or description) to update it, or with delete: true to remove it with its modules and views. Add modules with add_module. Draw a controller map (its modules in rail order with tag, bus address, maker, model, type and where each is drawn) with add_element symbol 'ctrlmap', params {ctrl: <controller id>}. place_controller lays its modules out on a GA sheet.",
    inputSchema: obj(
      {
        project,
        controller: { type: "string", description: "Existing controller: id, tag (its host module's, e.g. A2-5) or description" },
        description: { type: "string", description: "e.g. AHU-1 outstation" },
        delete: { type: "boolean" },
      },
      ["project"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const s = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : undefined);
        if (typeof a.controller === "string") {
          const c = controllerByRef(p, a.controller);
          if (a.delete === true) {
            deleteController(p, c.id);
            return { deleted: c.id, controllers: (p.controllers ?? []).map((x) => describeController(p, x)) };
          }
          updateController(p, c.id, { description: s("description") });
          return describeController(p, c);
        }
        if (s("description") !== undefined) {
          const c = addController(p, s("description") ?? "");
          return describeController(p, c);
        }
        return (p.controllers ?? []).map((x) => describeController(p, x));
      }),
  },
  {
    name: "add_module",
    description:
      "Add a module to a controller's rail, or change one (give 'module': its tag or id). type: psu, host, adapter, di, do, uio, ai, ao (an adapter carries the bus and power on to further modules: no channels, its terminals entered by hand); channels is its count (a DI-8 is type di, channels 8). Its pins are generated from pattern {channels, ids, first, group, start, shared, shareBy, form, roles, universal} (default: the type's usual one, with no roles; a host's is nothing): ids are each channel's pin ids in order ('VO RET CO', 'IO C', 'Y ⊥'), first the first pin number, group the name pattern ('DI#' → DI1, DI2…), start the first channel's number (for numbering across a controller), shared ids shared by shareBy channels (a common), form each channel's point form, roles each id's role, given to every channel ({I: 'input', C: 'common'}: set by hand, nothing is guessed; without them a channel does nothing in Simulate). Giving pattern to an existing module regenerates its pins (points that keep their name keep their form and label, and take the pattern's roles). A host can have channels of its own, of any mix: each pattern given to a host adds a run of one kind to its list instead of replacing it (first: a number it doesn't have yet; names it doesn't have yet), and universal 'in' makes each a universal input (a DI or an AI), 'io' a universal IO (any of the four). labels sets what each point does on this job: {DI1: 'SF-01 running'}, printed along its wire. spare: true adds a spare slot instead. Fine-tune pins with add_plant (plant: the module's tag) and its pins/points. Place its views with place_plant_view, near the top of a sheet: a module view's terminals are along its bottom edge.",
    inputSchema: obj(
      {
        project,
        controller: { type: "string", description: "Controller id, tag or description (for a new module or spare slot)" },
        module: { type: "string", description: "Existing module's tag or id, to change" },
        type: { type: "string", enum: MODULE_TYPES.map((t) => t.value) },
        channels: { type: "number" },
        address: { type: ["number", "null"], description: "Bus address set by hand (DIP switches); null: from rail order" },
        at: { type: "number", description: "Slot index on the rail (0 is first); a spare slot there is filled. Default: the end" },
        pattern: { type: "object", description: "How to generate its pins (see above)" },
        labels: { type: "object", description: "Point name → its job label" },
        spare: { type: "boolean", description: "Add a spare slot (Spare I/O) at 'at' instead of a module" },
        device: { type: "string", description: "Add the module from a saved model in the project's device table (its name or id): type, channels and pins as entered. Its maker and model are that device's (see the devices tool)" },
        saveModel: { type: "boolean", description: "With module: save it as a device in the device table (pins and all), sized for the GA, and make it that device" },
        move: { type: "number", description: "With module: move it to this slot index" },
        delete: { type: "boolean", description: "With module: delete it and its views" },
      },
      ["project"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const n = (k: string) => (typeof a[k] === "number" ? (a[k] as number) : undefined);
        const s = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : undefined);
        const types = new Set(MODULE_TYPES.map((t) => t.value as string));
        const type = s("type");
        if (type !== undefined && !types.has(type)) throw new ArgError(`type must be one of ${[...types].join(", ")}`);
        let item: PlantItem;
        if (typeof a.module === "string") {
          item = plantByRef(p, a.module);
          if (!item.module) throw new ArgError(`${a.module} isn't a controller's module`);
          const c = controllerById(p, item.module.controller)!;
          if (a.delete === true) {
            removeSlot(p, c.id, c.slots.findIndex((x) => x.module === item.id));
            return describeController(p, c);
          }
          updateModule(p, item.id, {
            type: type as ModuleType | undefined,
            channels: n("channels"),
            ...(a.address !== undefined ? { address: typeof a.address === "number" ? a.address : null } : {}),
          });
          if (a.pattern !== undefined) generateModule(p, item.id, patternArg(item.module.type, item.module.channels, a.pattern));
          if (n("move") !== undefined) moveSlot(p, c.id, c.slots.findIndex((x) => x.module === item.id), n("move")!);
          if (a.saveModel === true && !item.device) saveModuleDevice(p, item.id);
        } else {
          const c = controllerByRef(p, str(a, "controller"));
          if (a.spare === true) {
            addSpareSlot(p, c.id, n("at"));
            return describeController(p, c);
          }
          if (typeof a.device === "string") {
            const dev = p.devices?.find((d) => d.id === a.device || d.name === a.device);
            if (!dev?.module) throw new ArgError(`No controller module model "${a.device}" in the device table`);
            addModuleFromDevice(p, c.id, dev, n("at"));
            return describeController(p, c);
          }
          if (!type) throw new ArgError("Give the module's type");
          const t = type as ModuleType;
          item = addModule(p, c.id, {
            type: t,
            channels: n("channels"),
            at: n("at"),
            pattern: a.pattern !== undefined ? patternArg(t, n("channels"), a.pattern) : t === "host" || t === "adapter" ? null : undefined,
          });
          if (typeof a.address === "number") updateModule(p, item.id, { address: a.address });
        }
        if (a.labels && typeof a.labels === "object") {
          for (const [name, label] of Object.entries(a.labels as Record<string, unknown>)) {
            if (!item.points?.some((x) => x.name === name)) throw new ArgError(`${item.tag || "The module"} has no point ${name}`);
            op.updatePoint(p, item.id, name, { label: String(label ?? "") });
          }
        }
        return describeController(p, controllerById(p, item.module!.controller)!);
      }),
  },
  {
    name: "place_controller",
    description:
      "Lay a controller's modules out on a GA sheet (backplate or door back), side by side in rail order from x, y (mm from the top-left corner of the backplate, or of the door: the left end and top), snapped onto a DIN rail they sit across. Each is sized by its model from the device table, else generically by type and channels. Modules already on a GA are left where they are.",
    inputSchema: obj(
      { project, sheet, controller: { type: "string", description: "Controller id, tag or description" }, x: { type: "number" }, y: { type: "number" } },
      ["project", "sheet", "controller", "x", "y"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const page = pageByNumber(p, a.sheet);
        const c = controllerByRef(p, str(a, "controller"));
        const placed = new Set(p.pages.flatMap((pg) => (pg.gaItems ?? []).map((it) => it.module).filter(Boolean)));
        const ids = modulesOf(p, c).filter((m) => !placed.has(m.id)).map((m) => m.id);
        if (!ids.length) throw new ArgError("All its modules are on the panel already");
        return placeModulesOnGa(p, page.id, ids, [num(a, "x"), num(a, "y")]).map((it) => ({ id: it.id, module: p.plant.find((x) => x.id === it.module)?.tag, x: it.x, y: it.y, w: it.w, h: it.h }));
      }),
  },
  {
    name: "devices",
    description:
      "Design's Devices view (v0.5): everything that needs a real device (each drawn part, each terminal strip, each module and plant item) with the device it has, and the project's device table. set gives things a device: things are part tags (R3-16), strip names (X1) or plant tags; device is a device's name or id, or '' for none. A device that doesn't suit one of them is refused. add makes a device in this project first {name, maker, part, suits, w, h, d, va, takes, gives, ratingVa, efficiency, poles, ratedA, prints}: what a thing takes, gives and draws is its device's (takes {v, kind: ac, dc or both}; gives {v, ac}; efficiency 0 to 1; poles, a relay's, which Check compares with its contacts; ratedA, a breaker's, isolator's, fuse's or contactor's rated current, which Simulate reads its load against and the part prints with prints after it, v0.8 E107) (suits: relay, contactor, timer, mcb, isolator, fuse, terminal, lamp, pushbutton, selector, block, transformer, socket, connBlock, plugSocket, module, plant, or '' for anything; w × h as seen on the backplate, mm). What's placed on a GA takes its device's size. Each device has a serial (v0.8 E114), eight letters and digits given when it's made: how it's matched with its twin in the shared library, never by name. The library is kept apart from the project and synced only by hand, in Design's Devices window.",
    inputSchema: obj(
      {
        project,
        add: { type: "object", description: "A device to make in this project: {name, maker?, part?, suits?, w, h, d?, va?, takes?: {v, kind}, gives?: {v, ac}, ratingVa?, efficiency?, poles?, ratedA?, prints?, ways?}" },
        set: { type: "object", description: "{things: [tags or strip names], device: name or id, '' for none}" },
      },
      ["project"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        if (a.add !== undefined) {
          const o = (a.add ?? {}) as Record<string, unknown>;
          const t = (k: string) => (typeof o[k] === "string" ? (o[k] as string) : "");
          const n = (k: string) => (typeof o[k] === "number" ? (o[k] as number) : 0);
          const dev = op.addProjectDevice(p, { name: t("name"), maker: t("maker"), part: t("part"), kind: t("suits"), w: n("w"), h: n("h"), d: n("d") });
          const tk = o.takes as { v?: unknown; kind?: unknown } | undefined;
          const gv = o.gives as { v?: unknown; ac?: unknown } | undefined;
          op.updateProjectDevice(p, dev.id, {
            ...(n("va") > 0 ? { va: n("va") } : {}),
            ...(n("ratingVa") > 0 ? { ratingVa: n("ratingVa") } : {}),
            ...(n("efficiency") > 0 ? { efficiency: n("efficiency") } : {}),
            ...(n("poles") > 0 ? { poles: n("poles") } : {}),
            ...(n("ratedA") > 0 ? { ratedA: n("ratedA") } : {}),
            ...(t("prints") ? { prints: t("prints") } : {}),
            ...(n("ways") > 0 ? { ways: n("ways") } : {}),
            ...(tk && typeof tk.v === "number" ? { takes: { v: tk.v, ...(tk.kind === "ac" || tk.kind === "dc" || tk.kind === "both" ? { kind: tk.kind } : {}) } } : {}),
            ...(gv && typeof gv.v === "number" ? { gives: { v: gv.v, ...(typeof gv.ac === "boolean" ? { ac: gv.ac } : {}) } } : {}),
          });
        }
        if (a.set !== undefined) {
          const o = (a.set ?? {}) as Record<string, unknown>;
          const names = Array.isArray(o.things) ? o.things.filter((x): x is string => typeof x === "string") : [];
          if (!names.length) throw new ArgError("set.things: name what's to have the device");
          const rows = deviceRows(p);
          const keys = names.map((nm) => {
            const r = rows.find((x) => x.key === nm || x.tag.toLowerCase() === nm.trim().toLowerCase());
            if (!r) throw new ArgError(`Nothing that needs a device is called ${nm}`);
            return r.key;
          });
          const want = typeof o.device === "string" ? o.device.trim() : "";
          const dev = want ? p.devices?.find((d) => d.id === want || d.name.toLowerCase() === want.toLowerCase()) : undefined;
          if (want && !dev) throw new ArgError(`No device "${want}" in this project's device table`);
          op.setDevices(p, keys, dev?.id ?? null);
        }
        return {
          things: deviceRows(p).map((r) => ({ thing: r.tag, what: r.what, group: r.group, device: r.device?.name ?? null })),
          devices: (p.devices ?? []).map(({ kind, module: _m, ...d }) => ({ ...d, suits: kind })),
        };
      }),
  },
  {
    name: "label_wire",
    description:
      "Set what's printed along a wire: its conductor's number (locked so Renumber keeps it), its size where it differs from what it has by itself (its supply's, or the size of what feeds it), the cable it's in (free text, e.g. Cat6, printed beside its label and listed in the cables schedule), and this wire's core colour (IEC 60757 code, e.g. Bu, Bn, GnYe), set by hand: nothing automatic changes it after. Colour is held by each wire drawn between two ends (a leg); a leg not set by hand is Auto: it takes the colour of what it's connected to and follows it when that changes, and passes it on. An empty colour gives it back to Auto. With connected true, the connected wires set by hand that had this one's old colour change too. Empty number, cable and size clear them.",
    inputSchema: obj(
      {
        project,
        wire: { type: "string", description: "Wire (segment) id from get_page" },
        number: { type: "string" },
        cable: { type: "string", description: "The cable the whole wire is in: Cat6, USB, 2-pair screened" },
        size: { type: "string", description: "This wire's size in mm² (e.g. 6.0), from one termination to the next, where it differs from what it has by itself: printed with its colour. Everything it feeds takes it too, the other poles of its breaker and the neutral back with it, so it's set once. Empty, or the size it has by itself, clears it" },
        colour: { type: "string" },
        connected: { type: "boolean", description: "Change the connected wires that had this wire's colour too" },
      },
      ["project", "wire"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const seg = p.pages.flatMap((pg) => pg.segments).find((x) => x.id === a.wire);
        if (!seg) throw new ArgError(`No wire "${String(a.wire)}"`);
        if (typeof a.number === "string") op.setConductorNumber(p, seg.conductor, a.number, true);
        if (typeof a.cable === "string") op.setConductorCable(p, seg.conductor, a.cable);
        const page = p.pages.find((pg) => pg.segments.includes(seg))!;
        if (typeof a.size === "string") op.setWires(p, page.id, [seg.id], { size: a.size });
        const changed = typeof a.colour === "string" ? op.setWireColour(p, page.id, [seg.id], a.colour.trim() ? a.colour : null, { connected: a.connected === true }) : [];
        const c = p.conductors.find((x) => x.id === seg.conductor)!;
        const { size } = legWire(p, page, seg);
        return { conductor: c.id, number: c.number, ...(c.cable ? { cable: c.cable } : {}), ...(size ? { size } : {}), colour: seg.colour, colourSetByHand: !!seg.colourSet, recoloured: changed.length };
      }),
  },
  {
    name: "place_plant_view",
    description:
      "Place a view of a plant item or a controller's module, x, y being its first terminal. Plant is drawn once: on one view with all its terminals, or, with its power from the panel (define_plant's power and powerPoints, v0.8 E112), a section at a time, its Power and its Controls on views of their own; a view of a section already drawn is refused. A further view of plant shows the section not yet drawn; shows picks which (power, controls or both). A module view shows a run of channels in sequence: give 'channels', how many, and it takes them from the first channel no other view draws (a 16-way module: the first view 6 shows IO1–IO6, the next 6 shows IO7–IO12); left out, it takes every channel not drawn yet, up to the next view's first and no wider than a sheet (v0.9 E227); lower a view's with set_view_channels to leave some for another. Refused once every channel is drawn. A module with no channels (a host) shows every terminal, on one view. Plant's terminals are along the top of its box, 1 unit apart; a module's are along the bottom (its view goes near the top of the sheet, wires dropping from it).",
    inputSchema: obj(
      {
        project,
        sheet,
        plant: { type: "string", description: "Plant tag or id" },
        ...xy,
        channels: { type: "number", description: "A module view's number of channels, in sequence from the first free one; not for plant, which shows whole sections" },
        shows: { type: "string", enum: ["both", "power", "controls"], description: "A plant view's sections (v0.8 E112), where its power is from the panel: both, its Power or its Controls. Left out: both on its first view, the section not yet drawn on a further one" },
      },
      ["project", "sheet", "plant", "x", "y"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const page = pageByNumber(p, a.sheet);
        const item = plantByRef(p, str(a, "plant"));
        const el = op.placePlantView(
          p,
          page.id,
          item.id,
          [num(a, "x"), num(a, "y")],
          typeof a.channels === "number" ? a.channels : undefined,
        );
        const shows = a.shows === "both" || a.shows === "power" || a.shows === "controls" ? a.shows : undefined;
        if (shows && !item.module && String(el.params.shows ?? "both") !== shows) op.setPlantViewShows(p, page.id, el.id, shows);
        return describeElement(p, page, el);
      }),
  },
  {
    name: "set_view_channels",
    description:
      "Set how many channels a module view shows (its Channels), in sequence from its first channel. At least one, and no more than are free, to the next view's first channel or the module's end; delete a view that isn't wanted. Its terminals, and a shared common's place, follow.",
    inputSchema: obj({ project, id: { type: "string", description: "The module view's id" }, channels: { type: "number" } }, ["project", "id", "channels"]),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const id = str(a, "id");
        const page = pageOfElement(p, id);
        op.setViewChannels(p, page.id, id, num(a, "channels"));
        return describeElement(p, page, page.elements.find((e) => e.id === id)!);
      }),
  },
  {
    name: "add_section",
    description:
      "Draw a labelled dashed section box. The label may contain fields, e.g. '{plant:SF-01.tag} STARTER SECTION'.",
    inputSchema: obj(
      { project, sheet, label: { type: "string" }, ...xy, w: { type: "number" }, h: { type: "number" } },
      ["project", "sheet", "label", "x", "y", "w", "h"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const page = pageByNumber(p, a.sheet);
        return op.addSection(p, page.id, str(a, "label", false), [num(a, "x"), num(a, "y"), num(a, "w"), num(a, "h")]);
      }),
  },
  {
    name: "save_template",
    description: "Save a whole sheet, or one section box on it (give the section id), as a template.",
    inputSchema: obj({ project, sheet, name: { type: "string" }, section: { type: "string" } }, [
      "project",
      "sheet",
      "name",
    ]),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const page = pageByNumber(p, a.sheet);
        const t =
          typeof a.section === "string"
            ? saveSectionTemplate(p, page.id, a.section, str(a, "name"))
            : saveSheetTemplate(p, page.id, str(a, "name"));
        return { id: t.id, name: t.name, kind: t.kind, plant: t.plant.map((x) => x.tag) };
      }),
  },
  {
    name: "apply_template",
    description:
      "Stamp a template (by name or id). plant maps each template plant tag to a tag: an existing plant item, or a new one created with the template plant's terminals. Sheet templates become a new sheet (after 'after'); section templates go on 'sheet' with their top-left at x,y. Tags are cleared; run renumber after.",
    inputSchema: obj(
      {
        project,
        template: { type: "string" },
        plant: { type: "object", additionalProperties: { type: "string" }, description: 'e.g. {"SF-01": "SF-02"}' },
        title: { type: "string" },
        after: sheet,
        sheet,
        ...xy,
      },
      ["project", "template"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const ref = str(a, "template");
        const t = p.templates.find((x) => x.id === ref) ?? p.templates.find((x) => x.name === ref);
        if (!t) throw new ArgError(`No template "${ref}"`);
        const mapping: PlantMapping = {};
        for (const [from, to] of Object.entries((a.plant as Record<string, string>) ?? {})) {
          const src = t.plant.find((x) => x.tag === from || x.id === from);
          if (!src) throw new ArgError(`Template ${t.name} has no plant ${from}`);
          const existing = p.plant.find((x) => x.tag === to || x.id === to);
          mapping[src.id] = existing ? { plant: existing.id } : { newTag: to };
        }
        const r = stampTemplate(p, t.id, {
          plant: mapping,
          title: typeof a.title === "string" ? a.title : undefined,
          afterPageId: a.after !== undefined ? pageByNumber(p, a.after).id : undefined,
          pageId: a.sheet !== undefined ? pageByNumber(p, a.sheet).id : undefined,
          at: typeof a.x === "number" ? [a.x, num(a, "y", 0)] : undefined,
        });
        return { sheet: r.page.number, elements: r.elementIds.length };
      }),
  },
  {
    name: "renumber",
    description: "Generate all tags, terminal numbers, contact pole numbers and wire numbers. Locked ones are kept.",
    inputSchema: obj({ project }, ["project"]),
    run: async (a, ctx) => edit(ctx, str(a, "project"), (p) => renumber(p)),
  },
  {
    name: "check",
    description:
      "Rule checks: boundary crossings, loose contacts, coils without contacts, duplicate tags, unlinked link ends, unconnected terminals, plant terminals shown nowhere or twice, and a three-phase load not on three different lines of one three-phase supply (v0.8 E124: *M1: V and W are both on L2*, *M1: W isn't on a line*; which way round isn't checked).",
    inputSchema: obj({ project }, ["project"]),
    run: async (a, ctx) => {
      const p = await ctx.storage.load(str(a, "project"));
      return checkProject(p).map((f) => ({
        level: f.level,
        message: f.message,
        ids: f.ids.length ? f.ids : undefined,
      }));
    },
  },
  {
    name: "schedules",
    description:
      "Schedules generated from the drawing: terminals, cables (field: one per field cable, field plant only, split by band, with its cores: core, plant terminal, panel end, wire; named: every wire and cable screen given a Cable, with its cores: from, to, wire), io (every controller's points: controller, module, point (with where it's drawn if on a continuation), form, pins, label, wired to), plant (plant's points and what each terminal is wired to, by terminal: C → CCT 4 · NC → R2-7:A1), bom (bill of materials from the GA sheets), network (every device on each network with its port), or points (Design's points schedule, by system: tag, point, form, signal, type, goes to, controller, module, channel, via, wired).",
    inputSchema: obj({ project, kind: { type: "string", enum: ["terminals", "cables", "io", "plant", "bom", "points", "network"] } }, ["project", "kind"]),
    run: async (a, ctx) => {
      const p = await ctx.storage.load(str(a, "project"));
      switch (a.kind) {
        case "cables":
          return { field: cableSchedule(p), named: namedCables(p) };
        case "io":
          return ioSchedule(p);
        case "plant":
          return plantPointsSchedule(p);
        case "bom":
          return billOfMaterials(p);
        case "points":
          return pointsSchedule(p);
        case "network":
          return networkSchedule(p).rows;
        default:
          return terminalSchedule(p);
      }
    },
  },
  {
    name: "simulate",
    description:
      "Run the relay logic as drawn (DESIGN.md §9, controller.md §6). Start with everything off (isolators and breakers on), apply actions in order — {toggle: id} for switches, selectors, isolators, fuses and plant outputs that are clicked (id plant:<plant id>:<point>, listed in inputs), {press: id} for push buttons, {wait: seconds} for timers — and report after each step which coils are energised, which lamps lit, which plant points on, and each *never on while* that has happened (`set_never`); where the project's devices say draws or ratings, each supply's and each protective or switching device's load, live and max in amps (*Live 0.30 A · max 0.43 A of 2 A*), each load's own draw once (*0.21 A*, or *no draw set*, counting as 0, v0.8 E118), why a figure is *-- A* where no voltage is known, and a warning for each over its rating (v0.8 E103, E107) and one counting the loads with no draw. Supply is the Incoming supply part, transformers and plant supply out points; with none drawn, blocks and rails on a feeding conductor (Line, L1 to L3, +V, -V) supply and those on a return (Neutral, 0V, M) return.",
    inputSchema: obj(
      {
        project,
        actions: { type: "array", items: { type: "object" }, description: "e.g. [{\"toggle\": \"e_x\"}, {\"wait\": 10}, {\"press\": \"e_y\"}]" },
      },
      ["project"],
    ),
    run: async (a, ctx) => {
      const p = await ctx.storage.load(str(a, "project"));
      const c = compile(p);
      const tagOf = new Map<string, string>();
      for (const pg of p.pages) for (const el of pg.elements) tagOf.set(el.id, `${displayTag(el, p)}${el.label ? " " + resolveFields(el.label, p) : ""}`.trim());
      // Loads and ratings (v0.8 E103, E107), as Simulate shows them, in amps: each supply's and each
      // protective or switching device's figures, and a warning for each over its rating.
      const loadsAt = (s: SimState) => {
        if (!usesLoads(p)) return {};
        const r = supplyLoads(p, c, s);
        const warnings = [
          ...r.supplies.map((x) => overText(x.name, overRating(x), loadText(x.liveVa ?? 0, "A", x.volts, !!x.phases), loadText(x.worstVa, "A", x.volts, !!x.phases), loadText(x.ratingVa ?? 0, "A", x.volts, !!x.phases))),
          ...r.devices.map((d) => {
            const a = (v: number) => (Number.isNaN(v) ? "-- A" : `${Math.round(v * 100) / 100} A`);
            return overText(d.name, deviceOver(d), a(highestPole(d.poles.live)), a(highestPole(d.poles.worst)), `${d.ratedA ?? 0} A`);
          }),
          // Loads with no draw count as 0 (v0.8 E118): one line counting them.
          ...(r.loads.some((l) => l.unset) ? [noDrawText(r.loads.filter((l) => l.unset).length)] : []),
        ].filter((x): x is string => !!x);
        // Why a figure is *-- A* (v0.8 E118), beside it.
        const why = (lines: string[], w?: string) => (w && lines.some((l) => l.includes("-- A")) ? { why: w } : {});
        return {
          loads: {
            supplies: r.supplies.map((x) => ({ name: x.name, figures: supplyFigureLines(x, "A"), ...why(supplyFigureLines(x, "A"), x.why) })),
            devices: r.devices.map((d) => ({ name: d.name, figures: deviceFigureLines(d, "A"), ...(d.fusedTerminal ? { fusedTerminal: true } : {}), ...why(deviceFigureLines(d, "A"), d.why) })),
            // Each load's own figure: its draw once, or *no draw set* (v0.8 E118); none of what can't have a draw (v0.9 E959).
            loads: r.loads.filter((l) => l.drawn || l.unset).map((l) => ({ name: l.name, figure: loadFigureLines(l, "A")[0]!, ...why(loadFigureLines(l, "A"), l.why) })),
            ...(warnings.length ? { warnings } : {}),
          },
        };
      };
      const report = (s: SimState) => ({
        t: Math.round(s.t * 10) / 10,
        energised: Object.entries(s.energised).filter(([k, v]) => v && !c.points.has(k) && !k.endsWith(":f")).map(([k]) => tagOf.get(k) ?? k),
        lit: Object.entries(s.lamps).filter(([, v]) => v).map(([k]) => tagOf.get(k) ?? k),
        pointsOn: [...c.points.keys()].filter((k) => c.states.get(k)?.(s)).map((k) => c.names.get(k) ?? k),
        ...comeTrue(c, s, p),
        ...(s.short ? { short: true } : {}),
        ...(s.unstable ? { unstable: true } : {}),
        ...loadsAt(s),
      });
      let s = initialState(c);
      const steps: object[] = [{ step: "start", ...report(s) }];
      for (const raw of Array.isArray(a.actions) ? (a.actions as Record<string, unknown>[]) : []) {
        let act: Action;
        if (typeof raw.toggle === "string") act = { do: "toggle", el: raw.toggle };
        else if (typeof raw.press === "string") act = { do: "press", el: raw.press };
        else if (typeof raw.wait === "number") act = { do: "wait", seconds: raw.wait };
        else throw new ArgError("Each action is {toggle: id}, {press: id} or {wait: seconds}");
        if (act.do !== "wait" && !c.inputs.some((i) => i.el === act.el)) throw new ArgError(`${act.el} isn't something you can operate`);
        s = act.do === "wait" ? advance(c, s, act.seconds) : act.do === "press" ? press(c, s, act.el) : toggle(c, s, act.el);
        steps.push({ step: describeAction(c, act), ...report(s) });
      }
      return { inputs: c.inputs.map((i) => ({ id: i.el, kind: i.kind, name: tagOf.get(i.el) ?? c.names.get(i.el), label: i.label })), steps };
    },
  },
  {
    name: "read_logic",
    description:
      "The drawing's logic, read off its wiring each time (v0.9 E862): what puts each relay, lamp, plant input, controller's channel and switched rail on. Give a sheet's number for its lines, a thing for its own (and the lines it goes into), or neither for all of them. Each line has what it works, when it's on in words (*PCCT live and (HP-02 in Hand or …)*), what goes with it, whether the user marked it right or it's changed since, what's wrong with it (a second supply, a back-feed and where a contact stops it, a rail wired straight to another), and each *never on while* asked of it with whether the wiring holds it and, if not, how it comes about. It says nothing of what was meant: marking a line right is the user's.",
    inputSchema: obj({ project, sheet: { type: "integer", description: "A sheet's number" }, thing: { type: "string", description: "A tag (*R8-23*), '<plant tag> <point>', a channel (*A28-7:DO2*) or a rail (*FCCT*)" } }, ["project"]),
    run: async (a, ctx) => {
      const p = await ctx.storage.load(str(a, "project"));
      settleProject(p);
      if (typeof a.thing !== "string") return readLogic(p, typeof a.sheet === "number" ? { sheet: a.sheet } : {});
      const ref = refNamed(p, a.thing);
      if (!ref) throw new ArgError(`Nothing called "${a.thing}"`);
      const on = askedNamed(p, a.thing, true).worked?.ref ?? ref;
      const got = readLogic(p, { ref: on });
      return got.lines.length || got.notWired ? got : { ...got, note: `Nothing on the drawing works ${a.thing}` };
    },
  },
  {
    name: "set_never",
    description:
      "Ask that a thing is never on while something else is so (v0.9 E865), change one, or take one away. The wiring's judged there and then for every way its contacts can be: the answer says whether it's held and, if not, how it comes about. thing: what it's about, a relay, a lamp, a rail, a plant's or a controller's input. while: all of these at once, each {thing, on (true unless false), position (a selector's, by its name)}, e.g. [{thing: 'R8-16'}] or [{thing: 'FAI-01 Healthy', on: false}]. always: true turns it round, always on while. Give id to change one, id with delete: true to take it away, or only the project to list them.",
    inputSchema: obj(
      {
        project,
        id: { type: "string" },
        delete: { type: "boolean" },
        thing: { type: "string" },
        while: { type: "array", items: { type: "object" }, description: "All of them at once: [{thing, on, position}]" },
        always: { type: "boolean" },
        why: { type: "string" },
      },
      ["project"],
    ),
    run: async (a, ctx) => {
      const list = (p: Project) => logicSaid(p).never.map((n) => neverRead(p, n));
      if (!a.thing && !a.id) return list(await ctx.storage.load(str(a, "project")));
      return edit(ctx, str(a, "project"), (p) => {
        if (a.delete === true) return dropNever(p, str(a, "id")), list(p);
        const during = (Array.isArray(a.while) ? (a.while as Record<string, unknown>[]) : []).map((w) => {
          const name = String(w?.thing ?? "");
          const { asked } = askedNamed(p, name, w?.on !== false, typeof w?.position === "string" ? w.position : undefined);
          if (!asked) throw new ArgError(`Nothing called "${name}"${typeof w?.position === "string" ? ` with a position "${w.position}"` : ""} that can be on or off`);
          return asked;
        });
        let id = typeof a.id === "string" ? a.id : "";
        if (id) changeNever(p, id, { ...(during.length ? { while: during } : {}), ...(typeof a.always === "boolean" ? { always: a.always } : {}) });
        else {
          const name = str(a, "thing");
          const { worked } = askedNamed(p, name, true);
          if (!worked) throw new ArgError(refNamed(p, name) ? `The wiring doesn't work ${name}: ask it of what it does work` : `Nothing called "${name}"`);
          id = askNever(p, worked.ref, during, { always: a.always === true, ...(typeof a.why === "string" ? { why: a.why } : {}) });
        }
        return neverRead(p, logicSaid(p).never.find((n) => n.id === id)!);
      });
    },
  },
  {
    name: "export_pdf",
    description: "Export every sheet as one A4 landscape PDF. Returns where the file was saved.",
    inputSchema: obj({ project }, ["project"]),
    run: async (a, ctx) => {
      if (!ctx.exportPdf) throw new ArgError("PDF export isn't available here");
      return { saved: await ctx.exportPdf(str(a, "project")) };
    },
  },
  {
    name: "add_supply",
    description:
      "Add a supply (v0.6 E29: one voltage system, e.g. Mains or Controls), or update one (give its name or id as 'supply'). A supply has a name, a voltage in volts (between lines: 400 on a three-phase supply; either side of M on a DC split one) and a system: 1ph (Line, Neutral), 3ph (L1 L2 L3), 3ph-n (L1 L2 L3 Neutral), dc (+V, 0V) or dc-split (+V, M, -V). Its conductors are made to suit, each named as its role and given the next free tag, unless 'conductors' names, colours or tags them in that order. Changing the system adds or takes away conductors: one whose place is still there (Line becomes L1, a return stays a return) keeps its name, tag and colour. Distribution blocks and power rails pick a conductor with params.dist (a conductor id), and everything on one conductor is joined on every sheet; every wire on it carries its tag. An Incoming supply part picks a supply with params.supply, and its arrows are the supply's conductors. A rail is drawn heavy on a low-voltage supply, light on an extra-low one (up to 50 V AC or 120 V DC). Earth isn't a supply. Returns the supplies with their conductors.",
    inputSchema: obj(
      {
        project,
        supply: { type: "string", description: "Existing supply name or id, to update" },
        name: { type: "string" },
        voltage: { type: "number", description: "Volts" },
        system: { type: "string", enum: ["1ph", "3ph", "3ph-n", "dc", "dc-split", "ac-control"] },
        conductors: {
          type: "array",
          description: "New supply only: each conductor's name, colour (a core colour code, e.g. Bn, BuWh) and wire number (tag), in the system's order",
          items: { type: "object", properties: { name: { type: "string" }, colour: { type: "string" }, tag: { type: "number" } } },
        },
      },
      ["project"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const patch = {
          ...(typeof a.name === "string" ? { name: a.name } : {}),
          ...(typeof a.voltage === "number" ? { voltage: a.voltage } : {}),
          ...(typeof a.system === "string" ? { system: a.system as SupplySystem } : {}),
        };
        if (typeof a.supply === "string") {
          const s = p.supplies.find((x) => x.id === a.supply || x.name === a.supply);
          if (!s) throw new ArgError(`No supply "${a.supply}"`);
          op.updateSupply(p, s.id, patch);
        } else {
          const conductors = Array.isArray(a.conductors) ? (a.conductors as { name?: string; colour?: string; tag?: number }[]) : undefined;
          op.addSupply(p, { ...patch, name: str(a, "name"), ...(conductors ? { conductors } : {}) });
        }
        return p.supplies.map((s) => ({ ...s, conductors: op.supplyTree(p, s.id).map((x) => x.d) }));
      }),
  },
  {
    name: "update_conductor",
    description:
      "Change a supply's conductor: its name (printed beside its blocks and rails), its wire number (tag: every wire on it carries it; 0 is fine for a 0 V), its core colour (the wires on its blocks and rails with no colour take it) or its size in mm² (the wires on it have it unless given their own). Its role is its supply's. Give the conductor's id, or its supply and name as 'Controls: CCT'. A switched line (E49) is a line fed from another of its supply's lines through a switch the drawing has (LT from CCT through a lamp test button): its own name, tag and colour, the supply's voltage and return, and what switches it read from the drawing. Add one with 'switchedFrom' (the line it's switched from, id or 'Supply: name') and a conductor that doesn't exist yet named 'Supply: name' (or no conductor, for a name made up); give 'switchedFrom' for an existing switched line to switch it from another line; 'delete' deletes a switched line (its blocks and rails go local). A neutral can be switched too (PAN_N from N); no other return is. Given 'Signals' or 'External voltages', the two built-in rows of Supplies (v0.9 E921), it sets their colour and size, which every wire that's one takes by itself: a signal's is on a controller's input or analogue output, or on another IO point that no supply feeds; an external voltage's is someone else's, which the panel only switches. 'numberByTerminal' numbers each wire on it that lands on a terminal by that terminal, not by its tag (a pan assembly's neutral).",
    inputSchema: obj(
      {
        project,
        conductor: { type: "string", description: "Conductor id, or 'Supply: name'; or 'Signals', 'External ELV' or 'External LV'" },
        name: { type: "string" },
        tag: { type: "number" },
        colour: { type: "string" },
        numberByTerminal: { type: "boolean", description: "A wire on it that lands on a terminal takes the terminal's number" },
        size: { type: "string", description: "Its conductor size in mm² (e.g. 1.0): every wire on it has it unless given its own. Empty clears it" },
        switchedFrom: { type: "string", description: "A switched line: the line it's switched from, id or 'Supply: name'" },
        delete: { type: "boolean", description: "Delete this switched line" },
      },
      ["project"],
    ),
    run: async (a, ctx) =>
      edit(ctx, str(a, "project"), (p) => {
        const find = (want: string) => p.distributions.find((x) => x.id === want || op.conductorLabel(p, x) === want || `${p.supplies.find((s) => s.id === x.supply)?.name}: ${x.name}` === want);
        const want = typeof a.conductor === "string" ? a.conductor : "";
        const row = (Object.keys(WIRE_ROWS) as WireRow[]).find((k) => WIRE_ROWS[k] === want);
        if (row && !find(want)) {
          op.setWireRow(p, row, { ...(typeof a.colour === "string" ? { colour: a.colour } : {}), ...(typeof a.size === "string" ? { size: a.size } : {}) });
          return { [WIRE_ROWS[row]]: p.wireRows?.[row] ?? {} };
        }
        let d = want ? find(want) : undefined;
        const from = typeof a.switchedFrom === "string" ? find(a.switchedFrom) : undefined;
        if (typeof a.switchedFrom === "string" && !from) throw new ArgError(`No line "${a.switchedFrom}"`);
        if (!d && from) {
          const name = want.includes(": ") ? want.slice(want.indexOf(": ") + 2) : undefined;
          d = op.addSwitchedLine(p, from.id, { ...(name ? { name } : {}) });
        } else if (d && from) op.setSwitchedFrom(p, d.id, from.id);
        if (!d) throw new ArgError(`No conductor "${want}"`);
        if (a.delete === true) {
          op.deleteSwitchedLine(p, d.id);
          return { deleted: d.id };
        }
        op.updateDistribution(p, d.id, {
          ...(typeof a.name === "string" ? { name: a.name } : {}),
          ...(typeof a.tag === "number" ? { tag: a.tag } : {}),
          ...(typeof a.colour === "string" ? { colour: a.colour } : {}),
          ...(typeof a.size === "string" ? { size: a.size } : {}),
          ...(typeof a.numberByTerminal === "boolean" ? { numberByTerminal: a.numberByTerminal } : {}),
        });
        return d;
      }),
  },
];

export const INSTRUCTIONS = `Ferrule drafts control panel schematics on A4 landscape sheets.

Coordinates are grid units: x 0–${AREA_UNITS.w} across (${AREA_UNITS.w / 2} columns, 2 units each), y 0–${AREA_UNITS.h} down. Every terminal sits on a whole unit. Symbols are vertical by default (current flows top to bottom), so a ladder rung is a column of symbols between a CCT power rail (symbol 'rail') at the top and a 0V rail at the bottom, each on its supply's conductor: wire terminal to terminal down the column. Power busbars are distribution blocks (symbol 'busbar', tagged W, placed on the GA, needing a way for each wire drawn onto them); power rails are the common of a drawing, with no tag, drawn heavier on a low-voltage supply than an extra-low one.

Typical flow: create_project or pick one from list_projects → add_supply (Controls, 24 V DC: +V named CCT, 0V…) → add_element (distribution blocks and power rails with params.dist, contacts, coils, lamps, terminals) → connect → link contacts to their coils → add_plant / place_plant_view for field equipment below a panel boundary (update_page boundaryY), with terminals on the boundary → controller / add_module for an outstation or PLC, its module views placed at the top of a sheet and every one of a module's connections wired there (outputs that switch panel circuits go out through link ends: a wire connected to bare paper {x, y}, paired with the link end where it carries on) → renumber → check → view_page to look at the result → export_pdf.

Never type tags or wire numbers: renumber generates them, Ferrule's letters and the position (e.g. R3-16 = a relay at sheet 3, column 16; TX-3-16 a transformer). Labels can use fields such as {plant:SF-01.tag} so they follow the plant. Use templates (save_template / apply_template) for repeated sheets such as one starter per fan.`;

export { ArgError };
