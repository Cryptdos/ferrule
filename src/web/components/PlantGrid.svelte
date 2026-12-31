<script lang="ts">
  /**
   * Plant as a grid (v0.9 E419, N1's board 1 as redrawn; ruled 22 Dec 2026 20:11, 23 Dec 18:38 to 18:45): Equipment's
   * *Grid*, a view of its own led by the data, for setting up, on the one grid (`DataGrid`, §2a). **One row a point,** a
   * plant's tag and description repeated grey on its other rows; each cell's value, choices and checks are the plant's
   * (`plantgrid.ts`): its drop-down filtered by its row, a wrong value kept as typed and flagged with what's meant (*Use
   * it*), Check counting it. Grouped by system or not; the empty row at a group's foot takes a point on the plant above
   * or a new plant's tag. Ctrl+C copies the cells picked (across groups, with their *System*); Ctrl+V reads a
   * spreadsheet's lines into the import's review (E422), nothing going in till it's taken; Ctrl+D opens Duplicate ×n on
   * the picked rows' plant. Each change is one undo.
   */
  import { ownWords, wordsOf } from "../../core/owntag";
  import { plantById } from "../../core/elementindex";
  import { tidiedOnce } from "../../core/tidying";
  import { tick, untrack } from "svelte";
  import type { Dots } from "../griddots";
  import { heldByDevice, heldCol, deletePlant, updatePlant } from "../../core/ops";
  import { terminalsWithoutId } from "../../core/terminals";
  import { isLead, type PlantItem } from "../../core/model";
  import { addDesignPlant, addDesignPoint, commsPoint, protocolOf, deleteDesignPoint, duplicateAsTagged, placePlant, setPlantDesign } from "../../core/design";
  import { tagForm } from "../../core/tagform";
  import { nextTagFree } from "../../core/tagnext";
  import { PLANT_MARKS, plantLabel } from "../../core/model";
  import { suggestHere } from "../suggesthere";
  import { startPlacing } from "../placing";
  import { rowState } from "../descstep";
  import { choiceSays, protocolGroup } from "../../core/choicesays";
  import { newNetworkHere } from "../networkhere";
  import { heldSays, noMore } from "../heldsays";
  import { PLANT_COLS, addFromEmpty, cellOf, copyRows, fillCell, meantWord, optionsOf, rowsOfPlant, setCell, termSetsOf, typeOf, type PCol, type PRow } from "../../core/plantgrid";
  import { fits, followAgainAll, patternOf } from "../../core/descfromtag";
  import { aType } from "../../core/points";
  import { suitsKind } from "../../core/devices";
  import { ioWord, isBlankPoint, pointsSaid, pointsStand } from "../../core/devicepoints";
  import { reviewSheet, SHEET_COLS, takeSheet, type SheetLine, type SheetRow } from "../../core/gridsheet";
  import { deviceLibrary } from "../devices.svelte";
  import type { RvRow } from "./ReviewTable.svelte";
  import { gridFootKeys } from "../keys";
  import { landing, type PasteAt } from "../pastecells";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import { newDevice as newDeviceOf } from "../newdevice";
  import { viewsOf } from "../../core/modules";
  import PasteReview from "./PasteReview.svelte";

  type G = { key: string; label: string; system: string; plant: PlantItem[] };
  let {
    editor,
    plant,
    shown,
    dots,
    cols,
    onat,
    onsetup,
    onrows,
    ondetails,
    onhide,
    onpattern,
    onsystems,
    ontemplates,
    onhidden,
  }: {
    editor: Editor;
    /** Every plant, in the project's order: a row stays where it's put. */
    plant: PlantItem[];
    /** The rows the quick filters leave. */
    shown: Set<string>;
    /** What each row's cells still need. */
    dots: Map<string, Dots>;
    cols: PCol[];
    /** Where the cursor is: its column, and whether that's the plant's or its point's. */
    onat?: (col: PCol, side: "plant" | "point") => void;
    /** A cell's own way on: the panel at its step. */
    onsetup?: (col: PCol, side: "plant" | "point") => void;
    /** The rows picked, for what they share. */
    onrows?: (rows: PRow[]) => void;
    ondetails?: () => void;
    onhide?: (col: PCol) => void;
    /** The patterns' window, at a plant's. */
    onpattern?: (plantId: string) => void;
    /** The systems' window, opened at one. */
    onsystems?: (at: string) => void;
    /** The plant templates' window (v0.9 E823): to save plant as one, or to put one's in after a plant. */
    ontemplates?: (ask: { save?: string[]; after?: string }) => void;
    /** Asked for from outside the grid, and a quick filter's hiding it. */
    onhidden?: (item: PlantItem) => void;
  } = $props();
  const grouped = false;
  const groups: G[] = $derived([{ key: "", label: "", system: "", plant }]);

  const plantOf = (id: string) => plantById(editor.project, id);
  const prows = $derived(new Map(plant.flatMap(rowsOfPlant).map((r) => [r.id, r])));
  const prow = (row: GRow) => prows.get(row.id)!;

  /** What its description is: *teaches*, *inferred*, *manual*, *2 to set*; none where its shape has no pattern. */
  function pillOf(r: PRow) {
    // A plant's later rows say nothing, their words in line with the first's all the same.
    const st = r.first ? rowState(editor.project, plantOf(r.plant)!) : undefined;
    const LETTER = { teaches: "T", inferred: "I", manual: "M", toset: "?", toreview: "?" } as const;
    if (st) return { pill: { text: LETTER[st.kind], kind: st.kind, title: `${st.text.charAt(0).toUpperCase()}${st.text.slice(1)}. ${st.title}. Press for its pattern` } };
    return Object.keys(editor.project.tagPatterns ?? {}).length ? { pill: { text: "", kind: "blank", title: "" } } : {};
  }
  /** Why a point has nothing in a column, by its IO type; none where it can have. */
  function noCell(r: PRow, c: PCol): string | undefined {
    const it = plantOf(r.plant)!;
    const q = it.points?.find((q) => q.name === r.point);
    const type = typeOf(it, q);
    if (!type) return undefined;
    if (c === "network" && q?.form === "comms" && commsPoint(it) !== q) return isLead(protocolOf(it, q)) ? "A USB lead is no network: it goes to one other thing" : `It's on its network by its ${commsPoint(it)?.name} point`;
    if (c === "network") return type === "COMMS" ? undefined : `${aType(type)[0]!.toUpperCase()}${aType(type).slice(1)} has no network: a COMMS point has`;
    if (c === "channel" && (type === "COMMS" || type === "PWR")) return type === "COMMS" ? "A COMMS point is on a network, not a channel" : "A PWR point takes no channel";
    return undefined;
  }
  /** What a plant's device has the say of (ruled 30 Dec 2026, 12:37): changed there for all its plant, or here once it's dropped. */
  function lockOf(r: PRow, c: PCol): GCell["lock"] {
    const it = plantOf(r.plant);
    const q = it?.points?.find((x) => x.name === r.point);
    const held = heldByDevice(editor.project, it);
    // A row with nothing set is to be one of its device's points.
    if (!held || !q || !heldCol(held, c, q) || (isBlankPoint(q) && c !== "terminals")) return undefined;
    return heldSays(editor, it!, held.dev);
  }
  function gridRow(r: PRow, n: number): GRow {
    const cells: Record<string, GCell> = {};
    const need = dots.get(r.id) ?? {};
    for (const c of PLANT_COLS) {
      const x = cellOf(editor.project, r, c.key);
      const d = x.wrong ? undefined : need[c.key];
      cells[c.key] = {
        // A tag not given yet is a blank cell to fill, its corner saying so.
        text: c.key === "tag" && !plantOf(r.plant)?.tag && !x.wrong ? "" : x.text,
        ...(x.grey ? { grey: true } : {}),
        ...(r.first && c.key === "tag" ? { strong: true } : {}),
        ...(c.key === "drawn" && x.text && r.first ? { go: "Go to it on the drawing" } : {}),
        ...(c.key === "network" && x.text && !x.wrong ? { go: `Go to ${x.text}, in Network` } : {}),
        ...(c.key === "device" && x.text && r.first && !x.wrong ? { go: `Go to ${x.text}, in the Devices window` } : {}),
        ...(c.key === "point" && r.point ? { plus: `Another point on ${plantLabel(plantOf(r.plant)!)}` } : {}),
        ...(c.key === "drawn" && r.first && !x.text && plantOf(r.plant)?.tag ? { act: { text: "Place", title: "Put it on a sheet: Draft, with it on the pointer" } } : {}),
        ...(c.key === "type" && r.point ? { go: "Set up its IO, a step at a time" } : {}),
        ...(x.wrong ? { wrong: { ...x.wrong, ...(x.wrong.meant ? { meantWord: meantWord(x.text, x.wrong.meant) } : {}) } } : {}),
        ...(c.key === "type" ? { badge: x.text } : {}),
        // What its IO type hasn't got is hatched: a channel is an IO point's, a network a comms point's (E724).
        ...(!x.text && noCell(r, c.key) ? { dead: true, title: noCell(r, c.key) } : {}),
        ...(lockOf(r, c.key) ? { lock: lockOf(r, c.key) } : {}),
        ...(d ? { dot: d } : {}),
        ...(!plantOf(r.plant)?.tag && r.first && GHOST[c.key] ? { ghost: GHOST[c.key] } : {}),
        ...(c.key === "description" && x.text && !x.wrong ? pillOf(r) : {}),
      };
    }
    const w = PLANT_COLS.filter((c) => cells[c.key]!.wrong).length;
    return { id: r.id, n, cells, ...(w ? { mark: { level: "warning" as const, n: w, title: `${w} value${w === 1 ? "" : "s"} kept as typed: Check counts ${w === 1 ? "it" : "them"}` } } : {}) };
  }
  const gridGroups: GGroup[] = $derived.by(() => {
    let n = 0;
    return [
      {
        key: "",
        rows: plant.flatMap(rowsOfPlant).filter((r) => shown.has(r.id)).map((r) => gridRow(r, ++n)),
        empty: { hint: "", cols: Object.fromEntries(PLANT_COLS.filter((c) => c.key !== "drawn").map((c) => [c.key, GHOST[c.key] ?? ""])), ghost: GHOST },
      },
    ];
  });
  /** What a new plant's cells ask for, standing in them till they're filled. */
  const GHOST: Partial<Record<PCol, string>> & Record<string, string> = { system: "<system>", tag: "<tag>", description: "<description>", mark: "<mark>", power: "<power>", point: "<point>", type: "<IO>", kind: "<kind>", signal: "<signal>", terminals: "<terminals>", channel: "<channel>", device: "<device>", network: "<network>" };
  const gridCols = $derived(cols.map((c) => PLANT_COLS.find((x) => x.key === c)!));

  let grid: DataGrid | undefined = $state();
  export const toEmpty = () => grid?.toEmpty("tag");
  export const clearFilters = () => grid?.clearFilters();
  export const columns = () => grid?.columns() ?? [];
  export const freezeTo = (c: string) => grid?.freezeTo(c);
  export const frozenTo = () => grid?.frozenTo() ?? "";
  /** Plant just put in, its first one's tag ready to type. */
  export function nameThem(ids: string[]) {
    const first = editor.project.plant.find((p) => ids.includes(p.id));
    if (first) void tick().then(() => grid?.editAt(rowsOfPlant(first)[0]!.id, "tag"));
  }
  /** A cell picked from the panel: its row's, in that column. */
  export const pickCell = (id: string, c: PCol) => grid?.pickCell(id, c);
  const SIDE = new Set<PCol>(["point", "type", "signal", "terminals", "channel"]);
  /** The row picked is what the rest of Design has picked, and the other way about (Check's Show, a jump from a sheet). */
  let told = "";
  let atTold = "";
  let pickTold = "";
  /** The rows picked, for what's done to them all. */
  let on: PRow[] = [];
  const pickKey = (p: typeof editor.designPick) => `${p.plant.join(",")}|${p.point ?? ""}`;
  function onpick(pick: GPick) {
    const rs = pick.rows.map((x) => prow(x.row)).filter(Boolean);
    onrows?.(rs);
    // Its rows changed under the same pick: nothing to say, and nothing picked elsewhere meanwhile (a new point) undone.
    const key = `${rs.map((r) => r.id).join(",")}|${pick.cols.join(",")}`;
    if (!rs.length || key === pickTold) return void (pickTold = key);
    pickTold = key;
    on = rs;
    const ids = [...new Set(rs.map((r) => r.plant))];
    const to = { plant: ids, ...(ids.length === 1 && rs[0]!.point ? { point: rs[0]!.point } : {}) };
    told = pickKey(to);
    if (pickKey(editor.designPick) !== told) editor.designPick = to;
    const c = pick.cols[0] as PCol;
    // Said as the cell moves, not as its row changes under it: the panel stays where it's being set.
    const now = `${told}|${c}`;
    if (pick.cols.length === 1 && now !== atTold) onat?.(c, SIDE.has(c) ? "point" : "plant");
    atTold = pick.cols.length === 1 ? now : "";
  }
  $effect(() => {
    const p = editor.designPick;
    const k = pickKey(p);
    untrack(() => {
      if (k === told || p.plant.length !== 1) return;
      told = k;
      const it = plantOf(p.plant[0]!);
      if (!it) return;
      const r = rowsOfPlant(it).find((x) => x.point === p.point) ?? rowsOfPlant(it)[0]!;
      // A quick filter hiding it goes (v0.9 E336): what's asked for is always shown.
      if (!shown.has(r.id)) onhidden?.(it);
      void tick().then(() => grid?.pickRow(r.id, true));
    });
  });

  /** Rows taken away: a plant with every row picked goes, else the points picked. One undo. */
  export function remove(ids: string[]) {
    const rs = ids.map((id) => prows.get(id)).filter((r): r is PRow => !!r);
    const by = new Map<string, PRow[]>();
    for (const r of rs) by.set(r.plant, [...(by.get(r.plant) ?? []), r]);
    let [pl, pt] = [0, 0];
    const single = ids.length === 1 && rs[0]?.point;
    if (
      !editor.apply((p) => {
        for (const [id, list] of by) {
          const it = p.plant.find((x) => x.id === id)!;
          if (list.length >= rowsOfPlant(it).length && !(single && fromPanel)) (deletePlant(p, id), pl++);
          else for (const r of list) if (r.point) (deleteDesignPoint(p, id, r.point), pt++);
        }
      })
    )
      return;
    editor.designPick = { plant: [] };
    editor.flash(`${[pl ? `${pl} plant` : "", pt ? `${pt} point${pt === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ")} deleted. Undo brings ${pl + pt === 1 ? "it" : "them"} back`);
  }
  let fromPanel = false;
  /** The panel's *Delete point*: the point alone, its plant left. */
  export function removePoint(id: string) {
    fromPanel = true;
    grid?.dropRows([id]);
    fromPanel = false;
  }

  /** Whether a cell takes an edit: a point's columns only where it has a point; *System* not the panel's; *IO type* not a comms row's. */
  function editable(row: GRow, c: string): boolean {
    const r = prow(row);
    const p = r && plantOf(r.plant);
    if (!p) return false;
    const col = c as PCol;
    if (col === "drawn") return false;
    if (col === "system") return !p.inPanel;
    if (col === "type" && !r.point) return true;
    if (noCell(r, col)) return !!row.cells[c]?.wrong;
    if (row.cells[c]?.lock) return false;
    if (col === "mark" || col === "power" || col === "tag" || col === "description" || col === "point" || col === "device") return true;
    return !!r.point;
  }
  function choices(row: GRow, c: string): GChoices | undefined {
    const r = prow(row);
    if (!r) return undefined;
    if (c === "point") {
      // On a row with nothing set: its device's points it hasn't got yet, one picked coming set up.
      const p = plantOf(r.plant);
      const q = p?.points?.find((x) => x.name === r.point);
      const dev = editor.project.devices?.find((d) => d.id === p?.device);
      const list = !p || !dev || (q && !isBlankPoint(q)) ? [] : pointsStand(p, dev).unused.map((d) => ({ text: d.name, says: [ioWord(d.form), d.signal].filter(Boolean).join(" · ") }));
      return list.length ? { head: `${dev!.name} has`, list } : undefined;
    }
    if (c === "terminals") {
      const q = plantOf(r.plant)?.points?.find((x) => x.name === r.point);
      if (!q) return undefined;
      const type = row.cells.type?.text;
      const signal = q.form === "comms" ? row.cells.signal?.text : "";
      return {
        // Its article by its type (v0.9 E471): *a PWR*, *an AI* (it read *an PWR*).
        head: `Terminals · the sets for ${type ? aType(type) : "it"}${signal ? `, ${signal}` : ""}`,
        list: termSetsOf(editor.project, plantOf(r.plant)!, q),
        extra: { text: "Set up its terminals…", run: () => onsetup?.("terminals", "point") },
        // *Set up its terminals…* at its foot (18:38), on the point's panel, beside the grid.
      };
    }
    const at = { plant: plantOf(r.plant), type: row.cells.type?.text };
    const list = optionsOf(editor.project, r, c as PCol).map((t) => ({ text: t, says: t === "" ? "none" : choiceSays(editor.project, c as PCol, t, at), ...(c === "signal" && at.type === "COMMS" ? { group: protocolGroup(t) } : {}), ...(c === "type" && t ? { tone: t.toLowerCase() } : {}) }));
    const extra = EXTRA[c as PCol]?.(row);
    // A signal is picked, or typed as anyone writes it (E797); the rest is off its list.
    const strict = c === "type" || c === "device" || c === "network" || c === "power" || c === "channel";
    return list.length || extra ? { ...(strict ? { strict } : {}), list, ...(extra ? { extra } : {}) } : undefined;
  }
  function oncommit(row: GRow, c: string, value: string): string | void {
    const r = { ...prow(row) };
    const col = c as PCol;
    const was = cellOf(editor.project, r, col);
    if (value !== was.text || was.wrong) {
      if (!editor.apply((p) => setCell(p, r, col, value))) return;
      const it = plantOf(r.plant);
      if (col === "system" && it?.system && was.text !== it.system && was.text.toLowerCase() === it.system.toLowerCase()) editor.flash(`${was.text} is ${it.system}, on all its plant`);
      if (col === "device" && it) {
        const dev = editor.project.devices?.find((d) => d.id === it.device);
        const off = pointsStand(it, dev).astray;
        if (off.length) editor.flash(`${dev!.name} has no ${off.join(" or ")}: name ${off.length === 1 ? "it" : "each"} as one of its points, or add ${off.length === 1 ? "it" : "them"} to the device`);
        // Its device's points are its rows now.
        return it.points?.some((q) => q.name === r.point) ? `${r.plant}:${r.point}` : rowsOfPlant(it)[0]!.id;
      }
      if (!r.point && col === "type" && it) return rowsOfPlant(it)[0]!.id;
      // A point not named yet is *Comms* once it's one.
      if (col === "type" && r.point && !it?.points?.some((q) => q.name === r.point)) return `${r.plant}:${it?.points?.find((q) => q.form === "comms")?.name ?? ""}`;
      const q = it?.points?.find((x) => x.name.toLowerCase() === value.trim().toLowerCase());
      return `${r.plant}:${col === "point" ? (q?.name ?? (value.trim() || (r.point ?? ""))) : (r.point ?? "")}`;
    }
  }
  /**
   * The right-click's own (v0.9 E629, 12:01): the manual descriptions picked following their patterns again at once, each
   * where its layout has a pattern its tag fits, the plants that teach left as they are. One undo.
   */
  function menuItems(pick: GPick) {
    const ids = [...new Set(pick.rows.map((x) => prow(x.row)?.plant).filter((x): x is string => !!x))];
    const can = editor.project.plant.filter((p) => ids.includes(p.id) && !p.module && !p.descByTag && !!p.description).filter((p) => {
      const pat = patternOf(editor.project, p.tag);
      return !!pat && pat.from !== p.id && fits(pat, p.tag);
    });
    const rows = pick.rows.map((x) => x.row);
    const copied = editor.project.plant.filter((p) => ids.includes(p.id) && !p.descByTag && wordsOf(editor.project, p, p.description));
    const one = ids.length === 1 ? plantOf(ids[0]!) : undefined;
    const at = one ? viewsOf(editor.project, one.id)[0] : undefined;
    // Plant kept as a template, or one's put in after these (v0.9 E823).
    const templates = [
      { label: `Save ${ids.length === 1 ? "it" : `the ${ids.length}`} as a template…`, title: "Its points, its device and its settings kept in the library, for any project", run: () => ontemplates?.({ save: ids, after: ids[ids.length - 1]! }) },
      { label: "From a template…", title: "Plant kept in the library, put in after this, tags to give", run: () => ontemplates?.({ after: ids[ids.length - 1]! }) },
    ];
    const more = [
      ...(copied.length ? [{ label: copied.length === 1 ? "Say its own tag" : `Say their own tags (${copied.length})`, title: "In each description copied from another plant, the other's tag becomes its own. One undo", run: () => editor.apply((p) => { for (const c of copied) { const it = p.plant.find((x) => x.id === c.id)!; updatePlant(p, it.id, { description: ownWords(p, it, it.description) }); } }) }] : []),
      { label: "Go to it on the drawing", run: () => at && editor.goTo(at.el.id), off: !at, title: !one ? "Several plant are picked: pick one to go to it" : at ? `Sheet ${at.page.number}` : "Not drawn yet: place it first" },
      ...(at ? [] : [{ label: "Place it on a sheet", run: () => one && place(one.id), off: !one, title: one ? "Draft, with it on the pointer" : "Pick one to place it, or use To draw in Draft" }]),
      ...(one ? [{ label: one.hideNumbers ? "Show terminal numbers" : "Hide terminal numbers", run: () => editor.apply((p) => updatePlant(p, one.id, { hideNumbers: !one.hideNumbers })), off: !one.hideNumbers && (!one.terminals.length || terminalsWithoutId(one).length > 0), title: terminalsWithoutId(one).length ? "Each of its terminals needs a name first" : "On its view on the sheet" }] : []),
      ...(one ? [{ label: `New point on ${plantLabel(one)}`, title: "Another row for it", run: () => newPoint(one.id) }] : []),
      // Whole rows have the grid's own *Delete row*, with its key.
      ...(pick.cols.length === cols.length ? [] : [{ label: `Delete ${ids.length === 1 && rows.length === 1 ? "its row" : `${rows.length} rows`}`, title: "A plant with every row picked goes, else the points picked. One undo", run: () => grid?.dropRows(rows.map((r) => r.id)) }]),
    ];
    if (!can.length) return [...more, ...templates];
    return [
      ...more,
      ...templates,
      {
        label: "Follow their patterns again",
        title: `The manual descriptions picked (${can.length}) inferred from their patterns again, the plants that teach left as they are. One undo`,
        run: () => {
          let n = 0;
          if (editor.apply((p) => void (n = followAgainAll(p, can.map((x) => x.id))))) editor.flash(`${n} follow${n === 1 ? "s" : ""} ${n === 1 ? "its pattern" : "their patterns"} again`);
        },
      },
    ];
  }
  /** Several cells set at once, each its own value (a replace, a fill, a clear: v0.9 E509, E504, E528): one undo. */
  function onsetmany(sets: { row: GRow; col: string; value: string }[]) {
    many((p) => {
      for (const x of sets) fillCell(p, prow(x.row), x.col as PCol, x.value);
    });
  }
  /** An edit of many cells: the project tidied once after them all, not at each. */
  const many = (work: (p: typeof editor.project) => void): boolean => editor.apply((p) => tidiedOnce(p, () => work(p)));
  function onempty(gg: GGroup, c: string, value: string): string | void {
    const g = groups.find((x) => x.key === gg.key);
    if (!g) return;
    let made: string | undefined;
    const at = { system: g.system, rows: g.plant.flatMap(rowsOfPlant) };
    if (editor.apply((p) => void (made = addFromEmpty(p, at, c as PCol, value)))) return made;
  }
  function onuse(row: GRow, c: string, meant: string) {
    const r = { ...prow(row) };
    editor.apply((p) => setCell(p, r, c as PCol, meant));
  }
  /** A copy as a spreadsheet's lines (18:38): across groups, with their *System* first; headings and empty rows never. */
  function copy(pick: GPick): string {
    const across = grouped && new Set(pick.rows.map((x) => x.group.key)).size > 1;
    const cs = pick.cols as PCol[];
    return copyRows(editor.project, pick.rows.map((x) => prow(x.row)), across && !cs.includes("system") ? ["system", ...cs] : cs);
  }
  /** A paste (18:38): read into the import's review first, nothing in till it's taken. */
  let paste = $state<{ raw: SheetLine[]; where: string } | null>(null);
  const libraryNow = $derived(editor.project.useDeviceLibrary !== false && deviceLibrary.loaded ? deviceLibrary.list : []);
  /** The project as the paste would leave it: what a cell of its review can be set to is read from it. */
  let pasted: typeof editor.project | undefined;
  /**
   * Onto rows that are there, cells are set as they're typed, one undo: one cell or a block fills what's picked, over and
   * over where it's bigger; what runs past the last row is new rows.
   */
  function pasteCells(at: PasteAt): boolean {
    if (!at.row) return false;
    const { sets, same, past, keys } = landing<PCol>(at);
    // A plant's tag once, on whichever of its rows comes first.
    const tagged = new Set<string>();
    // Plant with no point yet takes a line's point whole: its first.
    const first = (row: GRow) => !prow(row).point && !!plantOf(prow(row).plant);
    const ok = sets.filter((x) => (editable(x.row, x.col) || (first(x.row) && POINTS.includes(x.col as PCol))) && !(x.col === "tag" && (tagged.has(prow(x.row).plant) || !tagged.add(prow(x.row).plant))));
    const kept = sets.filter((x) => x.row.cells[x.col]?.lock && x.value !== x.row.cells[x.col]!.text).length;
    if (!ok.length && !past.length) return same && !kept ? undefined : editor.flash(kept ? "Those are their device's: change them on it, or drop it here" : "Nothing there takes it"), true;
    // Others first, a point's name after: a row is found by its point's name. Its device last, to match what's there.
    const late = (c: string) => (c === "device" ? 2 : c === "point" ? 1 : 0);
    ok.sort((a, b) => late(a.col) - late(b.col));
    const over = new Set(ok.map((x) => `${x.row.id}|${x.col}`));
    const gone = (at.cut ?? []).filter((x) => !over.has(`${x.row.id}|${x.col}`));
    let made = 0;
    // A tag that's taken is the next one free (30 Dec 2026, 10:46); those cut or pasted over are free again.
    const tags = ok.filter((x) => x.col === "tag" && x.value);
    const tagOf = (row: GRow) => plantOf(prow(row).plant)?.tag ?? "";
    const said = countOn(tags, new Set([...tags.map((x) => tagOf(x.row)), ...gone.filter((x) => x.col === "tag").map((x) => tagOf(x.row))]));
    if (
      many((p) => {
        // What was cut goes first, so a channel or a tag is free for where it's moved to.
        for (const x of gone) setCell(p, { ...prow(x.row) }, x.col as PCol, x.value);
        for (const x of tags) if (tagOf(x.row)) updatePlant(p, prow(x.row).plant, { tag: "" });
        // The point a line makes on plant with none: named by its cell, or by itself, before what's set on it.
        const firsts = new Map<string, string>();
        for (const row of new Set(ok.filter((x) => first(x.row) && x.value && (x.col === "point" || POINTS.includes(x.col as PCol))).map((x) => x.row))) {
          const it = p.plant.find((q) => q.id === prow(row).plant)!;
          const name = ok.find((x) => x.row === row && x.col === "point")?.value;
          if (name) setCell(p, { ...prow(row) }, "point", name);
          else addDesignPoint(p, it.id);
          firsts.set(row.id, it.points![it.points!.length - 1]!.name);
        }
        for (const x of ok) {
          const mine = firsts.get(x.row.id);
          if (mine && x.col === "point") continue;
          if (!mine && first(x.row) && POINTS.includes(x.col as PCol)) continue;
          fillCell(p, { ...prow(x.row), ...(mine ? { point: mine } : {}) }, x.col as PCol, x.value);
        }
        made = addLines(p, past, keys, prow(at.shown[at.shown.length - 1]!)?.plant).length;
      })
    )
      editor.flash(`${at.cut ? "Moved" : "Pasted"} into ${ok.length} cell${ok.length === 1 ? "" : "s"}${made ? `, ${made} plant added` : ""}${kept ? `. ${kept} left as their device has them` : ""}${said}`);
    return true;
  }
  /** Tags pasted that are taken, each counted on to the next free, in place; and what's said of it. */
  function countOn(tags: { value: string }[], freed: Set<string>): string {
    const used = new Set(editor.project.plant.map((p) => p.tag).filter((t) => t && !freed.has(t)));
    const moved: [string, string][] = [];
    for (const x of tags) {
      const t = tagForm(x.value);
      const to = used.has(t) ? (nextTagFree(used, t) ?? t) : t;
      if (to !== t) moved.push([t, to]);
      x.value = to;
      used.add(to);
    }
    return !moved.length ? "" : moved.length === 1 ? `. ${moved[0]![0]} is taken, so it's ${moved[0]![1]}` : `. ${moved.length} tags were taken, so each is the next one free`;
  }
  /** The columns as they're shown, and from one on: the grid's own order. */
  const columnsNow = (): PCol[] => (grid?.columns() ?? cols) as PCol[];
  const POINTS: PCol[] = ["type", "signal", "terminals", "channel", "network"];
  /** Lines put in as new plant: a line whose tag is the line above's (or already here) is another point on it. */
  function addLines(p: typeof editor.project, lines: string[][], keys: PCol[], above?: string): string[] {
    // Lines of points alone, no tag among their columns, are more points on the plant they run on from.
    const onto = above && !keys.some((k) => k === "tag" || k === "description" || k === "system") ? p.plant.find((x) => x.id === above) : undefined;
    const made: string[] = [];
    // Their devices last: a device given to plant with its points in matches them, and adds none that weren't pasted.
    const devices = new Map<string, string>();
    let last = p.plant.filter((x) => !x.module && !x.equipment).pop()?.id;
    for (const line of lines) {
      const v = Object.fromEntries(keys.map((k, i) => [k, (line[i] ?? "").trim()])) as Partial<Record<PCol, string>>;
      if (!Object.values(v).some(Boolean)) continue;
      let it = v.tag ? p.plant.find((x) => !x.module && x.tag === tagForm(v.tag!)) : onto;
      if (!it) {
        it = addDesignPlant(p, "", last);
        made.push(it.id);
        last = it.id;
        for (const k of ["tag", "system", "description", "mark", "power"] as PCol[]) if (v[k]) fillCell(p, { id: "", plant: it.id, first: true }, k, v[k]!);
        // *Panel* in its *System* is what plant in the panel says there, as the import reads it.
        if (v.system === "Panel") setPlantDesign(p, it.id, { inPanel: true });
      }
      if (v.device) devices.set(it.id, v.device);
      if (!v.point && !POINTS.some((k) => v[k])) continue;
      const name = it.points?.find((q) => q.name === v.point)?.name ?? addDesignPoint(p, it.id, v.point ? { name: v.point } : {}).name;
      for (const k of POINTS) if (v[k]) setCell(p, { id: "", plant: it.id, point: name, first: false }, k, v[k]!);
    }
    for (const [id, d] of devices) setCell(p, { id: "", plant: id, first: true }, "device", d);
    return made;
  }
  function pickMade(ids: string[]) {
    void tick().then(() => grid?.pickRows(editor.project.plant.filter((p) => ids.includes(p.id)).flatMap(rowsOfPlant).map((r) => r.id)));
  }
  function onpaste(_text: string, at: PasteAt) {
    if (at.whole && at.cut && at.row) return moveRows(at.whole, at.row);
    if (at.whole && !at.cut && pasteRowsCopied(at.whole, at.picked)) return;
    const { read } = at;
    const [rows, keys] = [read.lines.filter((l) => l.some((x) => x.trim())), read.keys as PCol[]];
    if (!rows.length) return;
    const t = keys.indexOf("tag");
    // Whole rows, or a table with its tags, are plant; anything else pasted on a row is its cells.
    if (!read.rows && !(read.named && t >= 0) && pasteCells(at)) return;
    const here = new Set(editor.project.plant.map((p) => p.tag).filter(Boolean));
    let said = "";
    // Copied from here, or tags alone: more plant, each tag that's taken the next one free, a plant's points kept together.
    if (t >= 0 && !read.named && (at.own || rows.every((l) => l.length === 1))) {
      const firsts = [...new Set(rows.map((l) => tagForm(l[t] ?? "")).filter(Boolean))].map((value) => ({ was: value, value }));
      said = countOn(firsts, new Set());
      const to = new Map(firsts.map((x) => [x.was, x.value]));
      for (const l of rows) if (l[t]) l[t] = to.get(tagForm(l[t]!)) ?? l[t]!;
    }
    // From a spreadsheet, tags already here: what would change is shown first.
    if (t >= 0 && rows.some((l) => here.has(tagForm(l[t] ?? "")))) {
      const raw = rows.map((l, i): SheetLine => ({ line: i + 1, cells: Object.fromEntries(keys.map((k, n) => [k, (l[n] ?? "").trim()])) }));
      if (raw.length) paste = { raw, where: "the plant" };
      return;
    }
    let made: string[] = [];
    if (!many((p) => void (made = addLines(p, rows, keys)))) return;
    editor.flash(`${made.length} plant added${said}`);
    pickMade(made);
  }
  /** Whole rows cut and pasted on a row: their plant put above it. */
  function moveRows(rows: GRow[], onto: GRow) {
    const ids = [...new Set(rows.map((r) => prow(r)?.plant).filter((x): x is string => !!x))];
    const to = prow(onto).plant;
    if (ids.includes(to)) return;
    if (editor.apply((p) => { for (const id of ids) placePlant(p, id, to); })) (editor.flash(`${ids.length} plant moved`), pickMade(ids));
  }
  /** Alt and an arrow: the plant picked up or down past the next one shown. */
  function onmove(rows: GRow[], dir: -1 | 1) {
    const ids = [...new Set(rows.map((r) => prow(r).plant))];
    const seen = [...new Set(plant.flatMap(rowsOfPlant).filter((r) => shown.has(r.id)).map((r) => r.plant))];
    const next = dir < 0 ? seen[seen.indexOf(ids[0]!) - 1] : seen[seen.indexOf(ids[ids.length - 1]!) + 1];
    if (!next) return;
    editor.apply((p) => { if (dir < 0) for (const id of ids) placePlant(p, id, next); else placePlant(p, next, ids[0]!); });
  }
  /** Rows put in, empty, above or below: the first one's tag ready to type. */
  function oninsert(row: GRow, below: boolean, n: number) {
    const by = prow(row).plant;
    const made: string[] = [];
    if (
      !editor.apply((p) => {
        for (let k = 0; k < n; k++) {
          const it = addDesignPlant(p, "", made[made.length - 1] ?? by);
          made.push(it.id);
        }
        if (!below) for (const id of made) placePlant(p, id, by);
      })
    )
      return;
    void tick().then(() => grid?.editAt(`${made[0]}:`, "tag"));
  }
  /** What a fill puts in next: a tag's number counted on past those taken, and the channels free after the first. */
  function series(from: GRow[], c: string, texts: string[], n: number): string[] | undefined {
    if (c === "tag") {
      const used = new Set(editor.project.plant.map((p) => p.tag).filter(Boolean));
      const out: string[] = [];
      let t = texts[texts.length - 1]!;
      if (!/\d/.test(t)) return Array.from({ length: n }, () => t);
      for (let k = 0; k < n; k++) {
        t = nextTagFree(used, t) ?? "";
        used.add(t);
        out.push(t);
      }
      return out;
    }
    if (c === "channel") {
      const r = prow(from[from.length - 1]!);
      const list = optionsOf(editor.project, r, "channel");
      const i = list.indexOf(texts[texts.length - 1]!);
      return i > 0 ? list.slice(i + 1, i + 1 + n) : undefined;
    }
    return undefined;
  }
  function go(row: GRow, c: string) {
    if (c === "type") {
      grid?.pickRow(row.id, true);
      return void tick().then(() => onsetup?.("type", "point"));
    }
    if (c === "device") return void (devOf(row) && editor.goToDevice(devOf(row)!.id));
    if (c === "network") return editor.goToNetwork(prow(row).plant, plantOf(prow(row).plant)?.network ?? "");
    const v = viewsOf(editor.project, prow(row).plant)[0];
    if (v) editor.goTo(v.el.id);
  }
  /** Set in one of several cells picked, a value goes to them all: one undo. */
  function oncommitmany(rows: GRow[], c: string, value: string) {
    const rs = rows.map((r) => prow(r)).filter(Boolean);
    many((p) => rs.forEach((r) => setCell(p, { ...r }, c as PCol, value)));
  }
  /** A device made from the plant as it's set up, given to every one picked, and opened in Devices. */
  function newDevice(row: GRow) {
    const ids = editor.designPick.plant.includes(prow(row).plant) ? editor.designPick.plant : [prow(row).plant];
    newDeviceOf(editor, ids.map((id) => `plant:${id}`));
  }
  const devOf = (row: GRow) => editor.project.devices?.find((d) => d.id === plantOf(prow(row)?.plant ?? "")?.device);
  const EXTRA: Partial<Record<PCol, (row: GRow) => NonNullable<GChoices["extra"]>>> = {
    system: (row) => ({ text: "Systems…", says: "rename, order", run: () => onsystems?.(plantOf(prow(row)?.plant ?? "")?.system ?? "") }),
    device: (row) => ({ ...(devOf(row) ? { also: { text: `Go to ${devOf(row)!.name}`, says: "In the Devices window", run: () => editor.goToDevice(devOf(row)!.id) } } : {}), text: "New device…", says: editor.designPick.plant.length > 1 ? `for the ${editor.designPick.plant.length} picked` : "from this plant", run: () => newDevice(row) }),
    description: (row) => ({ text: "Its pattern…", says: "every tag of its shape", run: () => onpattern?.(prow(row).plant) }),
    tag: () => ({ text: "Set up its tag…", run: () => onsetup?.("tag", "plant") }),
    power: () => ({ text: "Set up its power…", run: () => onsetup?.("power", "plant") }),
    network: (row) => {
      const them = [...new Set((on.some((r) => r.id === row.id) ? on : [prow(row)]).filter((r) => r && commsPoint(plantOf(r.plant)!)?.name === r.point).map((r) => r.plant))];
      return { text: "New network…", says: them.length > 1 ? `with the ${them.length} picked on it` : "with it on it", run: () => newNetworkHere(editor, them) };
    },
    type: () => ({ text: "Set up its IO…", run: () => onsetup?.("type", "point") }),
    signal: () => ({ text: "Set up its IO…", run: () => onsetup?.("signal", "point") }),
    channel: (row) => {
      const them = (on.some((r) => r.id === row.id) ? on : [prow(row)]).filter((r) => r?.point);
      return { text: them.length > 1 ? `Suggest for the ${them.length} picked` : "Suggest its channel", says: "the next free", run: () => suggestHere(editor, them) };
    },
  };
  /** Straight on to a sheet: Draft, with it on the pointer. */
  function place(id: string) {
    const it = plantOf(id);
    if (it) startPlacing(editor, it);
  }
  /** The (+): an empty plant at the foot, each cell saying what goes in it, the first one ready to type. */
  function addRow() {
    let id = "";
    if (editor.apply((p) => void (id = addDesignPlant(p, "", plant[plant.length - 1]?.id).id))) void tick().then(() => grid?.editAt(`${id}:`, (grid?.columns() ?? cols)[0]!));
  }
  function emptyChoices(c: string): GChoices | undefined {
    const say = (list: string[], strict = true): GChoices => ({ ...(strict ? { strict } : {}), list: list.map((text) => ({ text, says: choiceSays(editor.project, c as PCol, text) })) });
    if (c === "system") return editor.project.systems?.length ? say(editor.project.systems, false) : undefined;
    if (c === "mark") return say(PLANT_MARKS.filter((m) => m.value !== "other").map((m) => m.label), false);
    if (c === "power") return say(["None", "By others", "From the panel"]);
    if (c === "type") return say(["DI", "DO", "AI", "AO", "PWR", "COMMS"]);
    // A device picked first: a new plant with its points, terminals and mark.
    if (c === "device") {
      const list = (editor.project.devices ?? []).filter((d) => suitsKind(d, "plant"));
      return list.length ? { strict: true, head: "A new plant, set up as it is", list: list.map((d) => ({ text: d.name, says: pointsSaid(d.points ?? []) })) } : undefined;
    }
    return undefined;
  }
  /** Another point on a plant: its row under the plant's others, its name ready to type. */
  function newPoint(id: string) {
    let name = "";
    const it = plantOf(id);
    const held = heldByDevice(editor.project, it);
    if (held?.points && !pointsStand(it!, held.dev).unused.length) return noMore(editor, held.dev);
    if (editor.apply((p) => void (name = addDesignPoint(p, id).name))) void tick().then(() => grid?.editAt(`${id}:${name}`, "point"));
  }
  /**
   * Whole rows copied and pasted are more plant: a copy of each, or of one, as many as the rows picked. Its tag the next
   * number free; one with no number left empty, to type. No channel comes with it. One undo.
   */
  function pasteRowsCopied(rows: GRow[], at?: GPick): boolean {
    const ids = [...new Set(rows.map((r) => prow(r)?.plant).filter((x): x is string => !!x))];
    const from = editor.project.plant.filter((p) => ids.includes(p.id));
    if (!from.length) return false;
    const onto = new Set(at?.rows.map((x) => prow(x.row)?.plant).filter(Boolean)).size;
    const copies = from.length === 1 ? Math.max(1, onto) : 1;
    const used = new Set(editor.project.plant.map((p) => p.tag).filter(Boolean));
    const tags = Array.from({ length: copies }, () =>
      from.map((p) => {
        const t = /\d/.test(p.tag) ? nextTagFree(used, p.tag) : undefined;
        if (t) used.add(t);
        return t ?? "";
      }),
    );
    let made: PlantItem[] = [];
    if (!editor.apply((p) => void (made = duplicateAsTagged(p, ids, tags).plant))) return true;
    const blank = made.filter((p) => !p.tag).length;
    editor.flash(`${made.length} plant added${blank ? `: ${blank === made.length ? "type their tags" : `${blank} need a tag`}` : ""}`);
    const fresh = made.map((p) => p.id);
    void tick().then(() => grid?.pickRows(editor.project.plant.filter((p) => fresh.includes(p.id)).flatMap(rowsOfPlant).map((r) => r.id)));
    return true;
  }
  function onduplicate(rows: GRow[]) {
    // Duplicate ×n on the picked rows' plant (18:38), as Ctrl+D copies in Panel.
    editor.duplicateOf = [...new Set(rows.map((r) => prow(r).plant))];
    editor.open.designDuplicate = true;
  }


  const total = $derived({ plant: groups.reduce((a, g) => a + g.plant.length, 0), points: groups.reduce((a, g) => a + g.plant.reduce((b, p) => b + (p.points?.length ?? 0), 0), 0), systems: (editor.project.systems ?? []).length });
  /** Its keys along its foot (18:45), brief: `keys.ts`'s rows (R41). */
  // Its keys along its foot, as every grid's (v0.9 E512, R41: `keys.ts`'s rows).
  const footKeys = gridFootKeys({ duplicate: true });
</script>

<DataGrid
  bind:this={grid}
  groups={gridGroups}
  cols={gridCols}
  label="Plant as a grid"
  {editable}
  {choices}
  {oncommit}
  {onempty}
  {onuse}
  {onpick}
  ondeleterows={(rows) => remove(rows.map((r) => r.id))}
  {copy}
  {onpaste}
  every={PLANT_COLS}
  cutrows
  store="plant"
  freeze="tag"
  {series}
  {ondetails}
  onact={(row) => place(prow(row).plant)}
  onpill={(row) => onpattern?.(prow(row).plant)}
  onadd={addRow}
  {emptyChoices}
  rank={(c, t) => (c === "system" ? (t ? ((editor.project.systems ?? []).indexOf(t) + 1 || 9998) : 9999) : undefined)}
  colItems={(c) => (c === "system" ? [{ label: "Systems…", run: () => onsystems?.(""), title: "Rename one for all its plant, or put them in the order you want on the drawing" }] : c === "description" ? [{ label: "Patterns…", run: () => onpattern?.("") }] : [])}
  onplus={(row) => newPoint(prow(row).plant)}
  onhide={(c) => onhide?.(c as PCol)}
  {oninsert}
  {onmove}
  {onduplicate}
  ongo={go}
  replaceable={(row, c) => editable(row, c)}
  {oncommitmany}
  {footKeys}
  outOf={plant.flatMap(rowsOfPlant).length}
  count="{total.plant} plant · {total.points} point{total.points === 1 ? '' : 's'} · {total.systems} system{total.systems === 1 ? '' : 's'}"
  flash={(s) => editor.flash(s)}
  undo={() => editor.undo()}
  redo={() => editor.redo()}
  {onsetmany}
  {menuItems}
  emptyItems={() => [{ label: "From a template…", title: "Plant kept in the library, put in at the foot, tags to give", run: () => ontemplates?.({}) }]}
>
</DataGrid>
{#if paste}
  {@const raw = paste.raw}
  <PasteReview
    {editor}
    n={raw.length}
    where={paste.where}
    hint="Some of these tags are here already, so what would change is shown first."
    store="review.equipment"
    cols={SHEET_COLS}
    review={(p, edits, asNew) => { const r = reviewSheet(p, raw, { edits: edits as Record<string, Partial<Record<PCol, string>>>, asNew, library: libraryNow }); pasted = r.after; return r.rows as RvRow[]; }}
    choices={(r, c) => { const at = (r as unknown as SheetRow).at; const list = at && pasted ? optionsOf(pasted, at, c as PCol).map((t) => ({ text: t, says: t === "" ? "none" : "" })) : []; return list.length ? { list } : undefined; }}
    take={(p, rs, _edits, taken) => takeSheet(p, rs as unknown as SheetRow[], (r) => taken(r as unknown as RvRow), libraryNow)}
    onclose={() => (paste = null)}
  />
{/if}
