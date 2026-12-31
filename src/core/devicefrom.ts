/**
 * A device made from a part as it's drawn (v0.9 E225): what *New…* starts with wherever it's pressed, so nothing typed
 * on the part is typed again. Its kind and its size as now, its poles, auxiliaries, positions and the rest a device can
 * set on it (E291), a lamp's colour, its typed rating (the amps from *C20A*, the rest in *Prints*), or a plant's
 * terminals: its name, its maker, its part number and its true size are what's left to give it. A part with a device
 * already starts a copy of that one, with its own terminals or settings over it.
 */
import { isPowerForm } from "./points";
import { isBlankPoint, productPoint, withSpoken } from "./devicepoints";
import { newDeviceFor } from "./devicerows";
import { deviceHas, nextName, type DeviceHas, type DeviceTerminal, type ProjectDevice } from "./devices";
import { DRIVES, ownParam } from "./drives";
import { moduleTemplate } from "./controllers";
import { deviceById } from "./ga";
import { clone, type Element, type PlantItem, type Project } from "./model";
import { addProjectDevice, earthBarById, OpError, setDevices, type TookTerminals } from "./ops";
import { panById, panOf } from "./pan";
import { terminalId, terminalNumber } from "./terminals";
import { slavesOf } from "./xref";
import { voltageGives, voltageTakes } from "./voltage";

/** A rating as it's typed on a part, read as a device holds it: *C20A* is 20 A and *type C*; *500 VA* is a transformer's. */
export function ratingOf(text: string): Pick<ProjectDevice, "ratedA" | "prints" | "ratingVa"> {
  const va = /^\s*(\d+(?:\.\d+)?)\s*(k?)VA\s*$/i.exec(text);
  if (va) return { ratingVa: Number(va[1]) * (va[2] ? 1000 : 1) };
  const a = /^\s*(?:type\s*)?([A-Za-z])?\s*(\d+(?:\.\d+)?)\s*A\b[\s,]*(.*)$/i.exec(text);
  if (!a) return {};
  // A curve's letter prints as it does from any device: *20 A type C*.
  const rest = [a[1] ? `type ${a[1].toUpperCase()}` : "", /^[BCDKZ]$/i.test(a[3]!) ? `type ${a[3]!.toUpperCase()}` : a[3]!.trim()].filter(Boolean).join(" ");
  return { ratedA: Number(a[2]), ...(rest ? { prints: rest } : {}) };
}

/** What a part is drawn with that a device says: of its terminals alone (`terminals`), or all of it. */
function fromElement(project: Project, el: Element, kind: string, terminals: boolean): Partial<ProjectDevice> {
  const out: Record<string, unknown> = {};
  for (const d of DRIVES) {
    if (!d.symbols.includes(el.symbol) || !d.kinds.includes(kind) || (terminals && !d.terminals)) continue;
    const v = ownParam(el, d.param);
    // Left empty where the part has nothing to say: no auxiliaries, not ticked, not typed.
    if (v === "" || v === false || (v === 0 && d.field !== "poles")) {
      if (terminals && (v === 0 || v === false)) out[d.field] = v;
      continue;
    }
    out[d.field] = d.field === "positions" ? Number(v) : v;
  }
  // A contactor's normally closed main poles are its main contacts' (v0.8 E369), and a coil's device is for both.
  if (kind === "contactor" && el.symbol === "coil") {
    const nc = Math.max(0, ...slavesOf(project, el).map((s) => (s.el.symbol === "isolator" ? Number(s.el.params.mainNc) || 0 : 0)));
    if (nc) out.mainNc = nc;
  }
  if (!terminals) {
    // A push button's or a selector's contacts, on it and apart (v0.8 E363).
    if (kind === "pushbutton" || kind === "selector") out.poles = (Number(ownParam(el, "poles")) || 1) + slavesOf(project, el).length;
    if (kind === "lamp") out.colour = ownParam(el, "colour");
    if (typeof el.params.rating === "string") Object.assign(out, ratingOf(el.params.rating));
  }
  return out as Partial<ProjectDevice>;
}

/** A plant's terminals as a device holds them: number, id, group and how each is shown. */
export function terminalsOf(item: PlantItem): DeviceTerminal[] {
  return item.terminals.map((t) => {
    const pin = item.pins?.[t];
    const id = terminalId(item, t) || (terminalNumber(t) || t.startsWith("~#") ? "" : t.slice(1));
    return { n: terminalNumber(t), ...(id ? { id } : {}), ...(pin?.group ? { group: pin.group } : {}), ...(pin?.shownAs ? { shownAs: pin.shownAs } : {}) };
  });
}

/** A new device for a part (`el:`, `plant:`, `strip:`, `ebar:`, `asm:`), from the part as it's drawn; a plain one for none. */
export function deviceFrom(project: Project, key: string | undefined): Omit<ProjectDevice, "id" | "serial"> {
  const names = (project.devices ?? []).map((d) => d.name);
  const fresh = (name: string) => (names.includes(name) ? nextName(name, names) : name);
  const base = { name: fresh("New device"), maker: "", part: "", d: 0, ...newDeviceFor(project, key) };
  if (!key) return base;
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  const copyOf = (dev: ProjectDevice, over: Partial<ProjectDevice>): Omit<ProjectDevice, "id" | "serial"> => {
    const { id: _id, serial: _serial, ...was } = clone(dev);
    return { ...was, ...over, name: fresh(was.name) };
  };
  if (kind === "el") {
    const el = project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id);
    if (!el) return base;
    const dev = deviceById(project, el.device);
    return dev ? copyOf(dev, fromElement(project, el, dev.kind || base.kind, true)) : { ...base, ...fromElement(project, el, base.kind, false) };
  }
  if (kind === "plant") {
    const it = project.plant.find((p) => p.id === id);
    if (!it) return base;
    const own: Partial<ProjectDevice> = it.module ? (it.terminals.length ? { module: moduleTemplate(it) } : {}) : it.terminals.length ? { terminals: terminalsOf(it) } : {};
    const dev = deviceById(project, it.device);
    if (dev) return copyOf(dev, own);
    // Its *Takes* from its *Power input*'s voltage, its *Gives* from a *Power output*'s (v0.9 E611, ruled 15:23): what the
    // plant says it needs and gives, nothing taken from what's drawn.
    const pts = it.module ? [] : (it.points ?? []);
    const takes = voltageTakes(pts.find((q) => q.form === "supply-in" || q.form === "supply-io")?.signal);
    const gives = voltageGives(pts.find((q) => q.form === "supply-out")?.signal);
    // Its ticks, as its plant is: in the panel, powered (or giving), on a network.
    const power = gives ? "gives" : takes || it.power === "panel" || it.power === "others" || pts.some((q) => isPowerForm(q.form)) ? "takes" : "none";
    const has: DeviceHas = { panel: !!it.inPanel, power, net: it.connects === "comms" || it.connects === "both" };
    // Its points as they're set up, and what's drawn in its box (E719).
    const points = pts.filter((q) => !isBlankPoint(q)).map((q) => productPoint(withSpoken(it, q)));
    return { ...base, ...own, ...(it.module ? {} : { has, ...(points.length ? { points } : {}), ...(it.hideNumbers ? { hideNumbers: true } : {}), ...(it.mark ? { mark: it.mark, ...(it.markText ? { markText: it.markText } : {}) } : {}) }), ...(takes ? { takes } : {}), ...(gives ? { gives } : {}) };
  }
  if (kind === "ebar") {
    const bar = earthBarById(project, id);
    return bar ? { ...base, ...(bar.hole ? { thread: bar.hole } : {}), ...(bar.points ? { ways: bar.points } : {}) } : base;
  }
  if (kind === "asm") {
    const pan = panById(project, id);
    return pan ? { ...base, pan: clone(panOf(project, pan)) } : base;
  }
  return base;
}

/** *New…*: the device made from the first of these parts, and given to them all. */
export function makeDeviceFor(project: Project, keys: string[]): { id: string; took: TookTerminals[] } {
  if (!keys.length) throw new OpError("Pick a part to make a device for");
  const id = addProjectDevice(project, deviceFrom(project, keys[0])).id;
  return { id, took: setDevices(project, keys, id) };
}

/** A plant device's ticks with the plant that's it read: in the panel or not, whose supply, on a network. */
export function hasOf(project: Project, d: Partial<ProjectDevice>): ReturnType<typeof deviceHas> {
  const them = d.id ? project.plant.filter((p) => p.device === d.id) : [];
  return deviceHas(d, them.map((p) => {
    const fed = !!p.points?.some((q) => isPowerForm(q.form));
    return { inPanel: !!p.inPanel, connects: p.connects ?? "hardwired", powered: p.power === "panel" || p.power === "others" || fed, others: p.power === "others" && !fed };
  }));
}
/** A device as its figures are read: a plant device with its ticks (`hasOf`), any other as it is. */
export function deviceAs<D extends Partial<ProjectDevice>>(project: Project, d: D): D {
  if (d.kind !== "plant") return d;
  const { from: _from, ...has } = hasOf(project, d);
  return { ...d, has };
}
