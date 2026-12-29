/**
 * The import's review (v0.9 E422, N1's board 4, ruled 23 Dec 2026, 18:26 to 18:53): every row of a points sheet, a paste
 * from a spreadsheet (v0.9 E419) or a network sheet (v0.9 E340's, `netreview.ts`) shown against the project before any
 * of it goes in, each an *Add*, a *Change*, a *Rename*, the *Same*, a *Problem*, or what's in the project and *Not in
 * the file*. Each row is *Take*, *Keep* or *Skip*, set to start by its kind (adds, changes and renames taken, problems
 * skipped, what's not in the file kept), and its cells can be edited in place before it's taken: the row is reviewed
 * again as it changes, and the edits go in with what's taken, the file left as it is. A problem says what's meant where
 * it can (*NO doesn't suit an analogue input: you may want Return*), with a fix to take it (*Make it Return*). What's
 * taken goes in as one undo (the caller's).
 */
import { tagForm } from "./tagform";
import { POINT_FORMS, POINT_ROLES, digitalVoltage, plantLabel, type IoPoint, type PinRole, type PlantItem, type PointForm, type Project } from "./model";
import { addDesignPlant, addDesignPoint, addSystem, allocate, channelTypes, deleteDesignPoint, pointOnChannel, pointType, sensorKindsFor, setPlantDesign, signalsFor, updateDesignPoint } from "./design";
import { deletePlant, updatePlant } from "./ops";
import { aOrAn, ROLE_WORDS, roleMisfit, roleOfWord, termsText } from "./points";
import { isExampleTag, setPointTerms } from "./importpoints";

/** A points sheet's fields, as Ferrule names them: the import's own columns (v0.9 E340), with a point's channel (v0.9 E423). */
export const REVIEW_COLS = [
  ["system", "System"],
  ["tag", "Tag"],
  ["description", "Description"],
  ["point", "Point"],
  ["form", "Form"],
  ["signal", "Signal"],
  ["type", "Type"],
  ["terminals", "Terminals"],
  ["channel", "Channel"],
] as const;
export type RCol = (typeof REVIEW_COLS)[number][0];

/** A row as read, before it's reviewed: its line in the file (or the paste), and each field's text. */
export interface RawRow {
  line: number;
  cells: Partial<Record<RCol, string>>;
}

export type RowKind = "add" | "change" | "rename" | "same" | "problem" | "gone";
export type Decision = "take" | "keep" | "skip";
export const KIND_WORDS: Record<RowKind, string> = { add: "Add", change: "Change", rename: "Rename", same: "Same", problem: "Problem", gone: "Not in the file" };
/** What each kind is set to to start (18:53): adds, changes and renames taken, problems skipped, what's not in the file kept. */
export const START: Record<RowKind, Decision> = { add: "take", change: "take", rename: "take", same: "skip", problem: "skip", gone: "keep" };

/** A fix a problem offers (*Read it as AI*, *Make it Return*): a field set to what's meant. */
export interface Fix {
  label: string;
  col: RCol;
  value: string;
}
/** A row as the review's table shows it (`ReviewTable.svelte`), whatever the sheet: a points row, a network row. */
export interface RvLike {
  id: string;
  line?: number;
  kind: RowKind;
  what: string;
  cells: Record<string, string>;
  fixes?: Fix[] | { label: string; col: string; value: string }[];
  from?: string;
}
/** A row reviewed. */
export interface ReviewRow {
  /** Its key: its line in the file, or the project's plant or point for one not in it. */
  id: string;
  line?: number;
  kind: RowKind;
  /** Its fields as they'll go in (its edits made). */
  cells: Record<RCol, string>;
  /** What it does, or what's wrong. */
  what: string;
  /** A problem's fixes, and a rename's other way: taken as new. */
  fixes?: Fix[];
  /** A rename: the tag it renames. */
  from?: string;
  /** Read as new where it would be a rename (*Add it as new*). */
  asNew?: true;
}

/** The fields a row can be read with: its own, empty where it hasn't got one. */
const full = (cells: Partial<Record<RCol, string>>): Record<RCol, string> => Object.fromEntries(REVIEW_COLS.map(([k]) => [k, (cells[k] ?? "").trim()])) as Record<RCol, string>;

/** A form as the schedule writes it (*volt-free contact*), or its stored value, or *comms*. */
export function formOf(text: string): PointForm | "comms" | undefined {
  const t = text.trim().toLowerCase();
  if (!t) return undefined;
  if (t === "comms") return "comms";
  return POINT_FORMS.find((f) => f.label.toLowerCase() === t || f.value === t)?.value;
}
const formWord = (f: PointForm) => POINT_FORMS.find((x) => x.value === f)?.label.toLowerCase() ?? f;
/** An IO type's form, where a type alone says one (*AI* is an analogue output, read by the controller's input). */
const FORM_OF_TYPE: Record<string, PointForm> = { DI: "contact", DO: "dry-in", AI: "analogue-out", AO: "analogue-in" };

/** A signal as Ferrule spells it (v0.9 E340): one of `ok` in any case, a digital point's voltage as typed; else none. */
function signalAs(ok: string[], typed: string, form: PointForm): string | undefined {
  const low = typed.trim().toLowerCase();
  const found = ok.find((x) => x.toLowerCase() === low);
  if (found) return found;
  if (form === "powered-in" || form === "powered-out") return digitalVoltage(typed);
  return undefined;
}

/** A row's terminals read: each id and its role where it has one, and what's wrong with them where something is. */
function readTerms(text: string, form: PointForm | undefined): { terms: { id: string; role?: PinRole }[]; problem?: string; fix?: Fix } {
  const terms: { id: string; role?: PinRole }[] = [];
  const toks = text.split(/[\s,]+/).filter(Boolean);
  for (const tok of toks) {
    const eq = tok.indexOf("=");
    const id = (eq < 0 ? tok : tok.slice(0, eq)).trim();
    if (!id) return { terms, problem: `"${tok}" has no terminal before its =` };
    if (terms.some((t) => t.id === id)) return { terms, problem: `terminal ${id} is in it twice` };
    if (eq < 0) {
      terms.push({ id });
      continue;
    }
    const word = tok.slice(eq + 1);
    const role = roleOfWord(word);
    if (!role) return { terms, problem: `"${word}" isn't a role` };
    const why = form ? roleMisfit(role, form) : undefined;
    if (why && form) {
      // What's meant (19:41's *you may want Return*): the form's role this terminal hasn't been given yet.
      const taken = new Set(terms.map((t) => t.role));
      // Never *FE* (v0.9 E611): drawn only, it's offered, never what's meant.
      const meant = POINT_ROLES[form].map((r) => r.role).find((r) => r !== "fe" && !taken.has(r) && !toks.some((t) => roleOfWord(t.slice(t.indexOf("=") + 1)) === r));
      const fixText = meant ? toks.map((t) => (t === tok ? `${id}=${ROLE_WORDS[meant]}` : t)).join(" ") : undefined;
      return { terms, problem: `${ROLE_WORDS[role]} doesn't suit ${aOrAn(formWord(form))}${meant ? `: you may want ${ROLE_WORDS[meant]}` : ""}`, ...(fixText ? { fix: { label: `Make it ${ROLE_WORDS[meant!]}`, col: "terminals" as const, value: fixText } } : {}) };
    }
    terms.push({ id, role });
  }
  return { terms };
}

/** A row's own problem, where it has one, with what's meant: its fields as read, nothing compared with the project. */
export function rowProblem(c: Record<RCol, string>): { text: string; fixes?: Fix[] } | undefined {
  if (!c.tag) return { text: "No tag: a row is matched by its tag" };
  if (/\?$/.test(c.tag)) return { text: `${c.tag} isn't numbered yet: type a tag` };
  const form = formOf(c.form);
  const type = c.type.toUpperCase();
  if (c.form && !form) {
    // A type alone says the form (*AI*): offered.
    const f = FORM_OF_TYPE[type];
    return { text: `"${c.form}" isn't one of Ferrule's forms`, ...(f ? { fixes: [{ label: `Read it as ${formWord(f)}`, col: "form" as const, value: formWord(f) }] } : {}) };
  }
  if (c.point && form === "comms") return { text: "a point can't be comms" };
  if (c.point && !form) {
    const f = FORM_OF_TYPE[type];
    return { text: "no form", ...(f ? { fixes: [{ label: `Read it as ${formWord(f)}`, col: "form" as const, value: formWord(f) }] } : {}) };
  }
  if (form && form !== "comms" && c.signal) {
    const ok = signalsFor({ id: "", tag: c.tag, terminals: [], description: "" }, { name: c.point, form, pins: [] });
    if (!signalAs(ok, c.signal, form)) return { text: `"${c.signal}" isn't a signal for ${aOrAn(formWord(form))}${ok.length ? ` (${ok.slice(0, 6).join(", ")}${ok.length > 6 ? "…" : ""})` : ""}` };
  }
  if (form && form !== "comms" && type && type !== (pointType(form) ?? "")) {
    const want = pointType(form) ?? "";
    return { text: `${type} isn't what ${aOrAn(formWord(form))} needs (its form is ${want || "none"})`, ...(want ? { fixes: [{ label: `Read it as ${want}`, col: "type" as const, value: want }] } : {}) };
  }
  if (c.terminals) {
    if (!c.point) return { text: "terminals need a point to be on" };
    const t = readTerms(c.terminals, form && form !== "comms" ? form : undefined);
    if (t.problem) return { text: t.problem, ...(t.fix ? { fixes: [t.fix] } : {}) };
  }
  return undefined;
}

/** A point's channel as written: its module's tag and the channel's name, *A16-7 DO1* (v0.9 E423). */
export function channelText(project: Project, q: IoPoint | undefined): string {
  if (!q?.channel) return "";
  const m = project.plant.find((p) => p.id === q.channel!.module);
  return m ? `${plantLabel(m)} ${q.channel.point}` : "";
}
/**
 * A channel as written (*A16-7 DO1*), for a point of `type`: the module and channel it names, or why it isn't taken
 * (none of that name, one that can't take it, one taken by another); the point's own channel is its own.
 */
export function channelFor(project: Project, text: string, type: string | undefined, self?: { tag: string; point: string }): { ref?: { module: string; point: string }; why?: string } {
  const m = /^(.*\S)\s+(\S+)$/.exec(text.trim());
  if (!m) return { why: `${text}: a channel is its module's tag and the channel, A16-7 DO1` };
  const mod = project.plant.find((p) => p.module && plantLabel(p) === m[1]);
  const ch = mod?.points?.find((q) => q.name.toLowerCase() === m[2]!.toLowerCase());
  if (!mod || !ch) return { why: `${text}: no such channel here, taken with no channel` };
  if (type && !channelTypes(mod, ch).includes(type as "DI")) return { why: `${text} can't take a ${type}, taken with no channel` };
  const on = pointOnChannel(project, { module: mod.id, point: ch.name });
  if (on && !(self && on.plant.tag === self.tag && on.point.name === self.point)) return { why: `${text} has ${on.plant.tag} ${on.point.name} on it, taken with no channel` };
  return { ref: { module: mod.id, point: ch.name } };
}

/** A point's fields as the project has them, in the review's words. */
function pointCells(it: PlantItem, q: IoPoint | undefined, project?: Project): Record<RCol, string> {
  return full({ system: it.system ?? "", tag: it.tag, description: it.description, point: q?.name ?? "", form: q ? formWord(q.form) : it.connects === "comms" ? "comms" : "", signal: q?.signal ?? "", type: q ? (pointType(q.form) ?? "") : "", terminals: q ? termsText(it, q) : "", channel: project ? channelText(project, q) : "" });
}

/** A row's signal in Ferrule's spelling, matched in any case (v0.9 E340). */
function signalOf(c: Record<RCol, string>): string {
  const form = formOf(c.form);
  if (!form || form === "comms" || !c.signal) return c.signal;
  const ok = signalsFor({ id: "", tag: c.tag, terminals: [], description: "" }, { name: c.point, form, pins: [] });
  return signalAs(ok, c.signal, form) ?? c.signal;
}

/** What changes between a point as the project has it and as the row has it: *Signal 0–10 V → 2–10 V*. */
function changes(now: Record<RCol, string>, row: Record<RCol, string>, first: boolean): string[] {
  const out: string[] = [];
  const said = (k: RCol, label: string, a: string, b: string) => {
    if (a !== b) out.push(`${label} ${a || "none"} → ${b || "none"}`);
  };
  if (first) {
    said("description", "Description", now.description, row.description);
    if (row.system !== now.system) said("system", "System", now.system || "No system", row.system || "No system");
  }
  if (row.point) {
    if (row.form && formOf(row.form) !== formOf(now.form)) said("form", "Form", now.form, formWord(formOf(row.form) as PointForm));
    said("signal", "Signal", now.signal, signalOf(row));
    if (row.terminals && normTerms(row.terminals) !== normTerms(now.terminals)) said("terminals", "Terminals", now.terminals, normTerms(row.terminals));
    if (row.channel && row.channel !== now.channel) said("channel", "Channel", now.channel, row.channel);
  }
  return out;
}
/** Terminals written as the one line writes them: `Sig=Signal Ret=Return`, a role's word in Ferrule's spelling. */
function normTerms(text: string): string {
  return text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((t) => {
      const eq = t.indexOf("=");
      if (eq < 0) return t;
      const r = roleOfWord(t.slice(eq + 1));
      return r ? `${t.slice(0, eq)}=${ROLE_WORDS[r]}` : t;
    })
    .join(" ");
}

/**
 * A plant's points and description as one thing, to find a rename by: what a plant is but its tag. Its terminals count
 * where the file gives them (`terms`), as a sheet without them says nothing of them.
 */
const plantShape = (rows: Record<RCol, string>[], terms: boolean): string =>
  rows
    .map((r) => [r.description, r.point, formOf(r.form) ?? "", terms ? normTerms(r.terminals) : ""].join("\u0001"))
    .sort()
    .join("\u0002");

/**
 * Every row reviewed against the project (v0.9 E422). `edits` are each row's cells edited in place, by its id; `asNew`
 * the renames taken as new. A paste (v0.9 E419) has no *Not in the file*: only a whole file says what's gone.
 */
export function reviewRows(project: Project, raw: RawRow[], opts: { edits?: Record<string, Partial<Record<RCol, string>>>; asNew?: Set<string>; whole?: boolean } = {}): ReviewRow[] {
  const out: ReviewRow[] = [];
  const plant = project.plant.filter((p) => !p.module);
  const byTag = new Map(plant.map((p) => [p.tag, p]));
  const rows = raw
    .map((r) => {
      const id = `line:${r.line}`;
      const c = full({ ...r.cells, ...(opts.edits?.[id] ?? {}) });
      // Made capitals and hyphens, as a typed one is (v0.9 E301).
      c.tag = c.tag && !isExampleTag(c.tag) ? tagForm(c.tag) : c.tag;
      return { id, line: r.line, c };
    })
    .filter((r) => !isExampleTag(r.c.tag));
  // The file's tags, and its plant by tag, to find what's gone and what's renamed.
  const inFile = new Set(rows.map((r) => r.c.tag));
  const byFileTag = new Map<string, Record<RCol, string>[]>();
  for (const r of rows) byFileTag.set(r.c.tag, [...(byFileTag.get(r.c.tag) ?? []), r.c]);
  // A renamed plant: one in the project, not in the file, its points, terminals and description the same as a new tag's.
  const gone = plant.filter((p) => p.tag && !inFile.has(p.tag) && !p.inPanel);
  const cellsOf = (p: PlantItem) => (p.points?.length ? p.points : [undefined]).map((q) => pointCells(p, q, project));
  const renamed = new Map<string, PlantItem>();
  for (const [tag, rs] of byFileTag) {
    if (byTag.has(tag) || opts.asNew?.has(tag)) continue;
    const terms = rs.some((r) => r.terminals);
    const shape = plantShape(rs, terms);
    const was = gone.find((p) => !renamed.has(tag) && ![...renamed.values()].includes(p) && plantShape(cellsOf(p), terms) === shape);
    if (was) renamed.set(tag, was);
  }
  const seenPlant = new Set<string>();
  const seenPoint = new Set<string>();
  const addedLast = new Map<string, string>();
  for (const r of rows) {
    const c = r.c;
    const bad = rowProblem(c);
    if (bad) {
      out.push({ id: r.id, line: r.line, kind: "problem", cells: c, what: bad.text, ...(bad.fixes ? { fixes: bad.fixes } : {}) });
      continue;
    }
    const key = `${c.tag}\u0000${c.point}`;
    if (c.point && seenPoint.has(key)) {
      out.push({ id: r.id, line: r.line, kind: "problem", cells: c, what: `${c.tag} ${c.point} is in it twice` });
      continue;
    }
    if (c.point) seenPoint.add(key);
    const first = !seenPlant.has(c.tag);
    seenPlant.add(c.tag);
    const was = renamed.get(c.tag);
    if (was) {
      out.push({ id: r.id, line: r.line, kind: "rename", cells: c, from: was.tag, what: first ? `${was.tag} → ${c.tag} · points, description and terminals the same` : `with ${was.tag}'s rename`, fixes: [{ label: "Add it as new", col: "tag", value: c.tag }] });
      continue;
    }
    const it = byTag.get(c.tag);
    if (!it) {
      const desc = [c.type || (formOf(c.form) && formOf(c.form) !== "comms" ? pointType(formOf(c.form) as PointForm) : ""), formOf(c.form) === "comms" ? "comms" : c.form && formWord(formOf(c.form) as PointForm), signalOf(c), normTerms(c.terminals)].filter(Boolean).join(", ");
      const prev = addedLast.get(c.tag);
      addedLast.set(c.tag, desc);
      out.push({ id: r.id, line: r.line, kind: "add", cells: c, what: first ? `a new plant${desc ? `: ${desc}` : ""}` : prev === desc ? "a new point, as the row above" : `a new point on it: ${desc}` });
      continue;
    }
    const q = c.point ? it.points?.find((x) => x.name === c.point) : undefined;
    if (c.point && !q) {
      const desc = [pointType(formOf(c.form) as PointForm), formWord(formOf(c.form) as PointForm), signalOf(c), normTerms(c.terminals)].filter(Boolean).join(", ");
      out.push({ id: r.id, line: r.line, kind: "add", cells: c, what: `a new point on it: ${desc}` });
      continue;
    }
    const ch = changes(pointCells(it, q, project), c, first);
    const why = c.channel && c.point ? channelFor(project, c.channel, c.type || pointType(formOf(c.form) as PointForm), { tag: c.tag, point: c.point }).why : undefined;
    out.push({ id: r.id, line: r.line, kind: ch.length ? "change" : "same", cells: c, what: `${ch.length ? ch.join(" · ") : "the same"}${why ? ` · ${why}` : ""}` });
  }
  // What's in the project and not in the file (a whole file only): kept, to start.
  if (opts.whole) {
    for (const p of gone) {
      if ([...renamed.values()].includes(p)) continue;
      out.push({ id: `plant:${p.id}`, kind: "gone", cells: pointCells(p, undefined, project), what: "in the project, not in the file" });
    }
    for (const p of plant) {
      if (!inFile.has(p.tag)) continue;
      for (const q of p.points ?? []) if (!seenPoint.has(`${p.tag}\u0000${q.name}`)) out.push({ id: `point:${p.id}:${q.name}`, kind: "gone", cells: pointCells(p, q, project), what: "in the project, not in the file" });
    }
  }
  return out;
}

/** Each row's decision: its own where it's set, else its kind's to start (`start` overriding `START`). */
export function decisionOf(r: ReviewRow, decided: Record<string, Decision>, start: Partial<Record<RowKind, Decision>> = {}): Decision {
  const d = decided[r.id] ?? start[r.kind] ?? START[r.kind];
  // A problem can't be taken, nor the same row changed.
  if (r.kind === "problem" && d === "take") return "skip";
  if (r.kind === "same" && d === "take") return "keep";
  return d;
}

/** The foot's words (18:53): *Takes 38 adds, 6 changes and 1 rename · keeps 3 not in the file · skips 2 problems · one undo*. */
export function reviewSummary(rows: ReviewRow[], decide: (r: ReviewRow) => Decision): { said: string; taking: number } {
  const n = (k: RowKind, d: Decision) => rows.filter((r) => r.kind === k && decide(r) === d).length;
  const plural = (x: number, one: string, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;
  const took = [n("add", "take") && plural(n("add", "take"), "add"), n("change", "take") && plural(n("change", "take"), "change"), n("rename", "take") && plural(n("rename", "take"), "rename"), n("gone", "take") && `${n("gone", "take")} taken out`].filter(Boolean) as string[];
  const taking = rows.filter((r) => decide(r) === "take").length;
  const parts = [took.length ? `Takes ${took.length > 1 ? `${took.slice(0, -1).join(", ")} and ${took[took.length - 1]}` : took[0]}` : "Takes nothing"];
  const kept = n("gone", "keep") + n("gone", "skip");
  if (kept) parts.push(`keeps ${kept} not in the file`);
  const skipped = rows.filter((r) => r.kind !== "gone" && r.kind !== "same" && decide(r) !== "take").length;
  if (skipped) parts.push(`skips ${plural(skipped, rows.filter((r) => r.kind !== "gone" && r.kind !== "same" && decide(r) !== "take").every((r) => r.kind === "problem") ? "problem" : "row")}`);
  return { said: `${parts.join(" · ")} · one undo`, taking };
}

/**
 * Take what's to be taken (v0.9 E422), its edits with it: each plant added, changed or renamed, each point added or
 * changed, and, where *Take* is picked on what's not in the file, that taken out. The caller makes it one undo step.
 * Returns how many things changed.
 */
export function applyReview(project: Project, rows: ReviewRow[], decide: (r: ReviewRow) => Decision): number {
  let n = 0;
  const ensureSystem = (name: string) => {
    if (name && !(project.systems ?? []).includes(name)) addSystem(project, name);
  };
  const plantOf = (tag: string) => project.plant.find((p) => !p.module && p.tag === tag);
  const firstOf = new Set<string>();
  for (const r of rows) {
    if (decide(r) !== "take" || r.kind === "gone" || r.kind === "problem" || r.kind === "same") continue;
    const c = r.cells;
    const first = !firstOf.has(c.tag);
    firstOf.add(c.tag);
    let it = plantOf(c.tag);
    if (r.kind === "rename" && r.from && !it) {
      it = plantOf(r.from);
      if (it) {
        updatePlant(project, it.id, { tag: c.tag });
        n++;
      }
    }
    const form = formOf(c.form);
    if (!it) {
      ensureSystem(c.system);
      it = addDesignPlant(project, c.system);
      updatePlant(project, it.id, { tag: c.tag, description: c.description });
      if (form === "comms") setPlantDesign(project, it.id, { connects: "comms" });
      n++;
    } else if (first && r.kind === "change") {
      if (c.description !== it.description) updatePlant(project, it.id, { description: c.description });
      if (c.system !== (it.system ?? "")) {
        ensureSystem(c.system);
        setPlantDesign(project, it.id, { system: c.system });
      }
    }
    if (!c.point || !form || form === "comms") continue;
    const signal = signalOf(c);
    const q = it.points?.find((x) => x.name === c.point);
    if (!q) {
      addDesignPoint(project, it.id, { name: c.point, form, ...(signal ? { signal } : {}) });
      n++;
    } else if (r.kind === "change") {
      updateDesignPoint(project, it.id, c.point, { form, signal });
      n++;
    }
    // A signal that's only ever one kind of sensor sets it (v0.9 E340): an NTC is always passive.
    const kinds = signal && form === "analogue-out" ? sensorKindsFor(signal) : [];
    if (kinds.length === 1) updateDesignPoint(project, it.id, c.point, { sensor: kinds[0]!.value });
    if (c.terminals) setPointTerms(project, it.id, c.point, readTerms(c.terminals, form).terms);
    // Its channel where it names a free one that takes it (v0.9 E423); else it's left with none, for Suggest.
    if (c.channel) {
      const got = channelFor(project, c.channel, pointType(form), { tag: c.tag, point: c.point });
      if (got.ref)
        try {
          allocate(project, it.id, c.point, got.ref);
        } catch {
          /* its device can't take it: left with no channel, as the review said it might be */
        }
    }
  }
  for (const r of rows) {
    if (r.kind !== "gone" || decide(r) !== "take") continue;
    const [what, id, point] = r.id.split(":");
    if (what === "point" && id && point) {
      deleteDesignPoint(project, id, point);
      n++;
    } else if (what === "plant" && id && project.plant.some((p) => p.id === id)) {
      deletePlant(project, id);
      n++;
    }
  }
  return n;
}

/** The chips' counts (18:53): each kind's rows. */
export function kindCounts(rows: ReviewRow[]): Record<RowKind, number> {
  const out = { add: 0, change: 0, rename: 0, same: 0, problem: 0, gone: 0 } as Record<RowKind, number>;
  for (const r of rows) out[r.kind]++;
  return out;
}

/** A row's tag as the list shows it (a plant's label where it has no tag). */
export const rowTag = (project: Project, r: ReviewRow): string => {
  if (r.cells.tag) return r.cells.tag;
  const id = r.id.split(":")[1];
  const p = project.plant.find((x) => x.id === id);
  return p ? plantLabel(p) : "";
};
