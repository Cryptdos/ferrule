/**
 * What a plant row's cells still need, each said in its corner: amber where it's to set, red where Check has an error on
 * it, a ring where it's to come (a device, a channel). One place, read by the grid, its filters and its counts.
 */
import { commsPoint } from "../core/design";
import type { Finding } from "../core/checks";
import { descGaps } from "../core/descfromtag";
import type { IoPoint, PlantItem, Project } from "../core/model";
import type { PCol } from "../core/plantgrid";
import { isBlankPoint, pointsStand } from "../core/devicepoints";
import { deviceDiffs } from "../core/ops";
import { isPowerForm } from "../core/points";
import { pointSteps } from "./pointstatus";

/** *differs*: not as its device has it (its own filter's, never set-up that's left). */
export type CellDot = { level: "todo" | "later" | "differs" | "warning" | "error"; title: string };
export type Dots = Partial<Record<PCol, CellDot>>;

const STEP_COL: Record<string, PCol> = { io: "type", signal: "signal", sensor: "signal", goes: "channel", channel: "channel", terms: "terminals" };
const NEEDS: Partial<Record<PCol, string>> = { type: "Pick its IO type", signal: "Pick its signal", channel: "Not on a channel yet: pick one, or use Suggest in Controller", terminals: "Its terminals need naming, each with its role" };
/** The cell a finding is about, by what it names; its plant's tag, or its point's name, where it names none. */
function colOf(f: Finding): PCol {
  const m = f.message;
  if (/channel/i.test(m)) return "channel";
  if (/terminal|earth/i.test(m)) return "terminals";
  if (/protocol|network/i.test(m)) return "network";
  if (/device/i.test(m)) return "device";
  if (/signal|voltage/i.test(m)) return "signal";
  if (/power/i.test(m)) return "power";
  return f.design?.point ? "point" : "tag";
}

/**
 * Check's findings by plant, once a redraw: but not a point's having no channel, which its ring and *Unallocated* say
 * already (30 Dec 2026, 10:14: allocating is Suggest's, so it's never something left in a plant's set-up).
 */
export function findingsByPlant(findings: Finding[]): Map<string, Finding[]> {
  const out = new Map<string, Finding[]>();
  for (const f of findings) if (f.level !== "info" && f.design && !/goes to a channel and has none$/.test(f.message)) out.set(f.design.plant, [...(out.get(f.design.plant) ?? []), f]);
  return out;
}

export function rowDots(project: Project, p: PlantItem, q: IoPoint | undefined, first: boolean, found: Finding[] = []): Dots {
  const out: Dots = {};
  if (first) {
    if (!p.tag) out.tag = { level: "todo", title: "It needs a tag" };
    const gaps = descGaps(project, p);
    if (!p.description) out.description = { level: "todo", title: "It needs a description" };
    else if (gaps.length) out.description = { level: "todo", title: ["Still to set:", ...gaps].join("\n") };
    if (!p.device) out.device = { level: "later", title: "No device yet" };
  }
  // How it stands with its device (E719): a point the device hasn't got, one not as the device has it, a supply not said.
  const dev = p.device ? project.devices?.find((d) => d.id === p.device) : undefined;
  if (dev?.points?.length && q && !isBlankPoint(q)) {
    const st = pointsStand(p, dev);
    if (st.astray.includes(q.name)) out.point = { level: "todo", title: `${dev.name} has no ${q.name}. Name it as one of its points (${dev.points.map((x) => x.name).join(", ")}), or add it to the device` };
  }
  // What differs, on the cell it's in, and on its device's, which says it all (30 Dec 2026, 12:00).
  const diffs = dev ? deviceDiffs(p, dev) : [];
  if (first && diffs.length) out.device = { level: "differs", title: [`Not as ${dev!.name} has it now:`, ...diffs.map((x) => x.says), "Take the device's, in the panel's Device, puts it right"].join("\n") };
  for (const x of diffs) if (x.point ? x.point === q?.name : first) out[x.col] = { level: "differs", title: [out[x.col]?.title, x.says].filter(Boolean).join("\n") };
  if (first && !p.power && (dev?.has?.power === "takes" || dev?.has?.power === "gives") && !(p.points ?? []).some((x) => isPowerForm(x.form))) out.power = { level: "later", title: `${dev.name} is powered: By others, or From the panel?` };
  if ((q ? commsPoint(p) === q : p.connects === "comms") && !p.network) out.network = { level: "todo", title: "It's on comms: pick its network" };
  if (!q) {
    if (p.connects !== "comms") out.point = { level: "todo", title: "No point yet: pick its IO type, or type its name" };
  } else
    for (const s of pointSteps(project, p, q)) {
      const c = STEP_COL[s.key];
      if (!s.set && c && !out[c]) out[c] = { level: s.key === "channel" ? "later" : "todo", title: s.key === "goes" ? "Pick where it goes: a channel, or the panel only" : s.key === "sensor" ? "Say how it's powered: by its loop, or on its own supply" : (NEEDS[c] ?? `${s.label} to set`) };
    }
  for (const f of found) {
    if (f.design!.point ? f.design!.point !== q?.name : !first) continue;
    const c = colOf(f);
    const was = out[c];
    const level = f.level === "error" || was?.level === "error" ? "error" : "warning";
    out[c] = { level, title: [was && was.level !== "later" ? was.title : "", f.message].filter(Boolean).join("\n") };
  }
  return out;
}
export const dotsLeft = (d: Dots): number => Object.values(d).filter((x) => x.level !== "later" && x.level !== "differs").length;
