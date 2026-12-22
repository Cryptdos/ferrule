/**
 * Controller operations (controller.md §4): a controller is its modules in
 * rail order, with any spare slots. Each module is a plant item with
 * `module` set, so it's tagged by where its first view is (A3-23), wired,
 * scheduled and simulated like plant.
 */
import type { Controller, IoPoint, ModuleInfo, ModuleType, PlantItem, Project } from "./model";
import { clone, digitalVoltage, newId, sortDigital } from "./model";
import { OpError, addGaItem, addPlant, addProjectDevice, deletePlant, getPlant, nextPinNumber, setDevices, syncPlantViews, useLibraryDevice } from "./ops";
import type { DeviceEntry, ModuleTemplate, ProjectDevice } from "./devices";
import { moduleGaSize, snapToRail } from "./ga";
import type { GaItem } from "./model";
import { moduleTypeName, defaultPattern, deviceCommons, generateAdds, generatePins, moduleType, type ModulePattern } from "./modules";
export { deviceCommons, syncModuleCommons } from "./modules";
import { cleanPoints } from "./points";
import { tidyDesign } from "./design";

export function getController(project: Project, id: string): Controller {
  const c = project.controllers?.find((x) => x.id === id);
  if (!c) throw new OpError(`No controller "${id}"`);
  return c;
}

/** A controller and its modules are always A (R16, v0.9 E288): its *Prefix* box went, an override of the kind E288 removes. */
export function addController(project: Project, description = ""): Controller {
  const c: Controller = { id: newId("ctl"), description: description.trim(), prefix: "A", slots: [] };
  // Assigned, then pushed to through the project: in the editor the project is
  // a reactive proxy, and a push to the bare array it was given isn't seen.
  project.controllers ??= [];
  project.controllers.push(c);
  return c;
}

export function updateController(project: Project, id: string, patch: { description?: string; nameAt?: "top" | "side"; spareWanted?: number | null }): void {
  const c = getController(project, id);
  if (patch.description !== undefined) c.description = patch.description.trim();
  // *Spare IO wanted* (v0.9 E317): a whole percentage, 1 to 90; empty or 0 asks for none.
  if (patch.spareWanted !== undefined) {
    const v = patch.spareWanted === null || !Number.isFinite(patch.spareWanted) ? 0 : Math.round(patch.spareWanted);
    if (v < 0 || v > 90) throw new OpError("Spare IO wanted is a share of the channels, 0 to 90 %");
    if (v) c.spareWanted = v;
    else delete c.spareWanted;
  }
  // Where every one of its module views says its name (v0.8 E144): one choice for the whole controller.
  if (patch.nameAt === "side") c.nameAt = "side";
  else if (patch.nameAt === "top") delete c.nameAt;
  syncPlantViews(project);
}

/** Remove a controller, its modules and every view of them. */
export function deleteController(project: Project, id: string): void {
  const c = getController(project, id);
  for (const s of [...c.slots]) if (s.module && project.plant.some((p) => p.id === s.module)) deletePlant(project, s.module);
  project.controllers = (project.controllers ?? []).filter((x) => x.id !== id);
  if (!project.controllers.length) delete project.controllers;
}

export interface NewModule {
  type: ModuleType;
  channels?: number;
  /** Pins from a pattern (default: the type's usual one). Pass `null` for a module with no pins yet. */
  pattern?: Partial<ModulePattern> | null;
  /** Where on the rail (slot index); default: the end. */
  at?: number;
}

const channelsOf = (type: ModuleType, n: number | undefined) => (moduleType(type).channels ? Math.max(1, Math.min(64, Math.floor(n ?? 8))) : undefined);

/** Add a module to a controller's rail, with its pins generated from a pattern. */
export function addModule(project: Project, controllerId: string, m: NewModule): PlantItem {
  const c = getController(project, controllerId);
  const channels = channelsOf(m.type, m.channels);
  const item = addPlant(project, "", moduleType(m.type).label, [], { prefix: c.prefix });
  const info: ModuleInfo = { controller: c.id, type: m.type };
  if (channels) info.channels = channels;
  item.module = info;
  const slot = { module: item.id };
  const at = m.at === undefined ? c.slots.length : Math.max(0, Math.min(c.slots.length, Math.floor(m.at)));
  // Filling a spare slot takes its place.
  if (c.slots[at]?.spare) c.slots[at] = slot;
  else c.slots.splice(at, 0, slot);
  if (m.pattern !== null) generateModule(project, item.id, { ...defaultPattern(m.type, channels), ...(m.pattern ?? {}) });
  // A new module's shared returns are linked inside it (v0.4.x M6), as most datasheets have them.
  const shared = sharedPins(item);
  if (shared.length > 1) info.commons = [shared];
  return item;
}

/** A module's pins shared by more than one of its points: its commons. */
export function sharedPins(item: PlantItem): string[] {
  const pts = item.points ?? [];
  return item.terminals.filter((t) => pts.filter((q) => q.pins.includes(t)).length > 1);
}

/**
 * *Commons are linked inside the module* (v0.4.x M6): its shared pins are one
 * point in Simulate and in the wiring check, and its view shows the link. Off,
 * each is a pin of its own, as in files from before. Its device's say governs
 * (v0.9 E330, R46): with one that says, it's set there, not here.
 */
export function setModuleCommons(project: Project, plantId: string, on: boolean): void {
  const item = getPlant(project, plantId);
  if (!item.module) throw new OpError(`${item.tag || "That"} isn't a controller's module`);
  const said = deviceCommons(project, item);
  if (said && (said === "linked") !== on) throw new OpError(`Its device says its commons are ${said === "linked" ? "linked inside" : "each its own"}: change it on the device`);
  const shared = sharedPins(item);
  if (on && shared.length > 1) item.module.commons = [shared];
  else delete item.module.commons;
  syncPlantViews(project);
}

/** Change a module's type, channel count or bus address. Its maker and model are its device's (v0.5 A38). */
export function updateModule(
  project: Project,
  plantId: string,
  patch: { type?: ModuleType; channels?: number; address?: number | null; description?: string; diWets?: string | null; diReads?: string[] | null },
): void {
  const item = getPlant(project, plantId);
  const m = item.module;
  if (!m) throw new OpError(`${item.tag || "That"} isn't a controller's module`);
  if (patch.type) m.type = patch.type;
  if (patch.channels !== undefined || patch.type) {
    const n = channelsOf(m.type, patch.channels ?? m.channels);
    if (n) m.channels = n;
    else delete m.channels;
  }
  if (patch.address !== undefined) {
    if (patch.address && patch.address >= 1) m.address = Math.min(255, Math.floor(patch.address));
    else delete m.address;
  }
  if (patch.description !== undefined) item.description = patch.description.trim();
  // Its digital inputs where its device doesn't say (v0.9 E61): the voltage it wets a volt-free contact at, and the
  // voltages it reads; any typed with AC or DC (v0.9 E133), or cleared.
  if (patch.diWets !== undefined) {
    const v = patch.diWets ? digitalVoltage(patch.diWets) : undefined;
    if (v) m.diWets = v;
    else if (patch.diWets) throw new OpError(`${patch.diWets} isn't a voltage with AC or DC: type it as 12 V DC`);
    else delete m.diWets;
  }
  if (patch.diReads !== undefined) {
    const r = sortDigital(patch.diReads ?? []);
    if (r.length) m.diReads = r;
    else delete m.diReads;
  }
  syncPlantViews(project);
}

/**
 * Fill a module's pins table from a pattern (controller.md §4), replacing
 * what it had. Points that keep their name keep their form, label and
 * what they follow; a terminal that went away is crossed out where it's
 * drawn, its wires kept (v0.9 E232).
 */
export function generateModule(project: Project, plantId: string, pattern: ModulePattern): void {
  const item = getPlant(project, plantId);
  if (!item.module) throw new OpError(`${item.tag || "That"} isn't a controller's module`);
  if (generateAdds(item.module.type)) return addChannels(project, item, pattern);
  const g = generatePins(pattern);
  // What it has now, and what it was cut down from (v0.9 E232): a swap made by mistake is put right by swapping back.
  const before = [...(item.points ?? []), ...(item.module.lost ?? []).filter((x) => !item.points?.some((q) => q.name === x.name))];
  const lost = before.filter((b) => !g.points.some((p) => p.name === b.name));
  if (lost.length) item.module.lost = lost;
  else delete item.module.lost;
  const points = g.points.map((p) => {
    const old = before.find((b) => b.name === p.name);
    if (!old) return p;
    // The form picked in Generate is the form its channels get (v0.9 E294): a channel that keeps its name kept its old
    // form before, so Generate's *Form* did nothing to it. Only what Generate makes: a point it doesn't make keeps its own.
    const kept: IoPoint = { ...old, pins: p.pins, form: p.form };
    // Generate's form isn't set by hand on the point (v0.9 E299).
    delete kept.formByHand;
    if (p.universal) kept.universal = p.universal;
    else delete kept.universal;
    // The pattern's roles go to every channel it makes (v0.6 E27); the old ones were for the old pins.
    if (p.roles) kept.roles = p.roles;
    else delete kept.roles;
    return kept;
  });
  // A view whose run was every channel goes on showing every channel; any other run is kept, and shortened
  // where it passes the module's new end or meets the next (tidyRuns, in syncPlantViews; v0.8 E94).
  const had = (item.points ?? []).length;
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (el.symbol !== "plant-view" || el.params.plant !== item.id) continue;
      if (el.params.first === 0 && el.params.count === had) el.params.count = Math.max(1, g.points.length);
    }
  }
  item.terminals = g.terminals;
  item.pins = Object.keys(g.pins).length ? g.pins : undefined;
  if (!item.pins) delete item.pins;
  const clean = cleanPoints(points, item.terminals);
  if (clean.length) item.points = clean;
  else delete item.points;
  if (pattern.channels && moduleType(item.module.type).channels) item.module.channels = pattern.channels;
  // Linked commons follow the new pins (v0.4.x M6).
  if (item.module.commons) {
    const shared = sharedPins(item);
    if (shared.length > 1) item.module.commons = [shared];
    else delete item.module.commons;
  }
  // Points allocated to channels the module no longer has let them go.
  tidyDesign(project);
  syncPlantViews(project);
}

/**
 * A host's channels (v0.6 E24): Generate adds a run of one kind of channel
 * to its list, numbered on from the pattern's first terminal; nothing it
 * has is changed. Terminal numbers and point names already used are refused.
 */
function addChannels(project: Project, item: PlantItem, pattern: ModulePattern): void {
  const g = generatePins(pattern);
  // A host is added with nothing (DE-47): a pattern that makes nothing adds nothing.
  if (!g.terminals.length) return;
  const taken = g.terminals.find((t) => item.terminals.includes(t));
  if (taken) throw new OpError(`${item.tag || "It"} already has a terminal ${taken}: start the numbering at ${nextPinNumber(item)}`);
  const named = g.points.find((p) => item.points?.some((q) => q.name === p.name));
  if (named) throw new OpError(`${item.tag || "It"} already has a point ${named.name}: give these channels other names`);
  item.terminals = [...item.terminals, ...g.terminals];
  const pins = { ...(item.pins ?? {}), ...g.pins };
  if (Object.keys(pins).length) item.pins = pins;
  item.points = cleanPoints([...(item.points ?? []), ...g.points], item.terminals);
  // A view whose run ran to the last channel takes the channels added, if nothing comes after it (v0.8 E94).
  const had = (item.points ?? []).length - g.points.length;
  for (const page of project.pages) {
    for (const el of page.elements) {
      if (el.symbol !== "plant-view" || el.params.plant !== item.id) continue;
      if (typeof el.params.first === "number" && typeof el.params.count === "number" && el.params.first + el.params.count === had) el.params.count = el.params.count + g.points.length;
    }
  }
  // Linked commons follow the new terminals (v0.4.x M6).
  if (item.module?.commons) {
    const shared = sharedPins(item);
    if (shared.length > 1) item.module.commons = [shared];
  }
  syncPlantViews(project);
  tidyDesign(project);
}

/** Add a spare slot (Spare I/O) to a controller's rail. */
export function addSpareSlot(project: Project, controllerId: string, at?: number): void {
  const c = getController(project, controllerId);
  const i = at === undefined ? c.slots.length : Math.max(0, Math.min(c.slots.length, Math.floor(at)));
  c.slots.splice(i, 0, { spare: true });
}

/** Take a slot off the rail: a spare goes; a module is deleted with its views. */
export function removeSlot(project: Project, controllerId: string, index: number): void {
  const c = getController(project, controllerId);
  const s = c.slots[index];
  if (!s) throw new OpError(`No slot ${index + 1}`);
  if (s.module && project.plant.some((p) => p.id === s.module)) deletePlant(project, s.module);
  else c.slots.splice(index, 1);
}

/** Move a slot along the rail (its bus address follows unless set by hand). */
export function moveSlot(project: Project, controllerId: string, from: number, to: number): void {
  const c = getController(project, controllerId);
  if (!c.slots[from]) throw new OpError(`No slot ${from + 1}`);
  const [s] = c.slots.splice(from, 1);
  c.slots.splice(Math.max(0, Math.min(c.slots.length, to)), 0, s!);
  syncPlantViews(project);
}

/** A spare slot's bus address, set by hand (null: from rail order). */
export function setSlotAddress(project: Project, controllerId: string, index: number, address: number | null): void {
  const c = getController(project, controllerId);
  const s = c.slots[index];
  if (!s) throw new OpError(`No slot ${index + 1}`);
  if (s.module) return updateModule(project, s.module, { address });
  if (address && address >= 1) s.address = Math.min(255, Math.floor(address));
  else delete s.address;
}

// ---------------------------------------------------------------------------
// Library models (controller.md §4) and the GA (§8)

/** A module's model as it stands: type, channels and pins table, for the device table. */
export function moduleTemplate(item: PlantItem): ModuleTemplate {
  const m = item.module;
  if (!m) throw new OpError(`${item.tag || "That"} isn't a controller's module`);
  return {
    type: m.type,
    ...(m.channels ? { channels: m.channels } : {}),
    terminals: [...item.terminals],
    ...(item.pins ? { pins: clone(item.pins) } : {}),
    // Roles go with the points (v0.6 E27): set by hand once, they're the model's.
    ...(item.points?.length ? { points: item.points.map((p) => ({ name: p.name, form: p.form, pins: [...p.pins], ...(p.roles ? { roles: { ...p.roles } } : {}), ...(p.universal ? { universal: p.universal } : {}) })) } : {}),
  };
}

/**
 * Save a module as a model in the project's device table (from there it can
 * go to the shared library with its datasheet), named by its type: *DI-16
 * module*. The module is then that device: its size on the GA comes from it.
 */
export function saveModuleDevice(project: Project, plantId: string, size?: { w: number; h: number }): ProjectDevice {
  const item = getPlant(project, plantId);
  const m = item.module;
  if (!m) throw new OpError(`${item.tag || "That"} isn't a controller's module`);
  const s = size ?? moduleGaSize(project, item);
  const dev = addProjectDevice(project, { name: `${moduleTypeName(m)} module`, maker: "", part: "", kind: "module", w: s.w, h: s.h, d: 0, module: moduleTemplate(item) });
  setDevices(project, [`plant:${item.id}`], dev.id);
  return dev;
}

/**
 * Add a module made from a model in the device table (or the shared
 * library, which brings a copy into the project): its type, channels and
 * pins as entered from the datasheet.
 */
export function addModuleFromDevice(project: Project, controllerId: string, device: ProjectDevice | DeviceEntry, at?: number): PlantItem {
  if (!device.module) throw new OpError(`${device.name} isn't a controller module`);
  const dev = "files" in device ? useLibraryDevice(project, device) : device;
  const t = dev.module!;
  const item = addModule(project, controllerId, { type: t.type, channels: t.channels, at, pattern: null });
  item.terminals = [...t.terminals];
  if (t.pins) item.pins = clone(t.pins);
  if (t.points?.length) item.points = cleanPoints(clone(t.points), item.terminals);
  item.device = dev.id;
  syncPlantViews(project);
  return item;
}

/**
 * Place modules on a GA side by side from `at` (their left end, mm), in
 * rail order: a controller as one item (controller.md §8). Snaps onto a DIN
 * rail where they sit across one.
 */
export function placeModulesOnGa(project: Project, pageId: string, moduleIds: string[], at: [number, number]): GaItem[] {
  const items = moduleIds.map((id) => getPlant(project, id));
  const sizes = items.map((it) => moduleGaSize(project, it));
  const h = Math.max(...sizes.map((s) => s.h));
  const page = project.pages.find((p) => p.id === pageId);
  const railY = page ? snapToRail(page, { x: at[0], y: at[1], w: sizes.reduce((a, s) => a + s.w, 0), h }) : null;
  let x = at[0];
  return items.map((it, i) => {
    const s = sizes[i]!;
    // Lined up by their middles on the rail.
    const y = (railY ?? at[1]) + (h - s.h) / 2;
    const g = addGaItem(project, pageId, { kind: "device", x, y, w: s.w, h: s.h, module: it.id });
    x += s.w;
    return g;
  });
}
