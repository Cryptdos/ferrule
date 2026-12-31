<script lang="ts">
  /**
   * A plant device's points and its terminals, as two grids (E719): **Points**, a row each, in Equipment's own columns, so
   * what's typed, picked, copied or pasted in one goes in the other; and **Terminals**, a row each as the data sheet lists
   * them, each with the point it's on and what it does there. Both are the one thing from its two ends. Each change is one
   * undo, saved by its owner (`onset`): a project's device or the library's.
   */
  import { tick } from "svelte";
  import type { DeviceEntry, DeviceTerminal, ProjectDevice } from "../../core/devices";
  import { STAND, editOnDevice, movePoints, pointsFromPlant, standItem, standProject } from "../../core/devicestand";
  import { addDesignPoint, deleteDesignPoint, updateDesignPoint } from "../../core/design";
  import { VOLTAGE_FORMS, plantLabel, type IoPoint, type PointForm, type Project } from "../../core/model";
  import { OpError } from "../../core/ops";
  import { PLANT_COLS, protocolsBy, cellOf, optionsOf, setCell, termSetsOf, typeOf, type PCol, type PRow } from "../../core/plantgrid";
  import { choiceSays, protocolGroup, typeSays } from "../../core/choicesays";
  import { ioWord } from "../../core/devicepoints";
  import { ioTypeOf, powerSignal } from "../../core/iotype";
  import type { Editor } from "../editor.svelte";
  import { landing, linesOf, type PasteAt } from "../pastecells";
  import TermsGrid from "./TermsGrid.svelte";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GRow } from "./DataGrid.svelte";

  type Held = { terminals: DeviceTerminal[]; points: IoPoint[] };
  let {
    editor,
    dev,
    part,
    onset,
  }: {
    editor: Editor;
    dev: ProjectDevice | DeviceEntry;
    part: "points" | "terminals";
    /** What it now holds, and a point renamed. */
    onset: (held: Held, renamed?: { from: string; to: string }) => void;
  } = $props();

  /** The project's own, so a change to it is the project's to undo; the library's has none, and `Ctrl+Z` leaves the drawing alone. */
  const mine = $derived("id" in dev && !!editor.project.devices?.some((d) => d.id === dev.id));
  const p = $derived(standProject(editor.project, dev));
  const it = $derived(standItem(p));
  const points = $derived(it.points ?? []);

  /** A change made, or why it can't be. */
  function run(fn: (p: Project) => void, renamed?: { from: string; to: string }): boolean {
    try {
      onset(editOnDevice(editor.project, dev, fn), renamed);
      return true;
    } catch (e) {
      if (!(e instanceof OpError)) throw e;
      editor.flash(e.message);
      return false;
    }
  }

  // Its points.
  const COLS = (["point", "type", "signal", "terminals"] as PCol[]).map((k) => ({ ...PLANT_COLS.find((c) => c.key === k)!, w: { point: 110, type: 62, signal: 104, terminals: 178 }[k as "point"]! }));
  const rowOf = (name: string): PRow => ({ id: "", plant: STAND, point: name, first: false });
  const GHOST: Record<string, string> = { point: "<point>", type: "<IO>", signal: "<signal>", terminals: "<terminals>" };
  const pointRows: GGroup[] = $derived([
    {
      key: "",
      rows: points.map((q, i): GRow => {
        const cells: Record<string, GCell> = {};
        for (const c of COLS) {
          const x = cellOf(p, rowOf(q.name), c.key as PCol);
          cells[c.key] = {
            text: x.text,
            ...(c.key === "point" ? { strong: true } : {}),
            ...(c.key === "type" ? { badge: x.text } : {}),
            ...(x.wrong ? { wrong: x.wrong } : {}),
            ...(c.key === "signal" && VOLTAGE_FORMS.has(q.form) ? { title: "Which way its power goes. Its voltage is the device's own, under Power" } : {}),
            ...(c.key === "signal" && ioTypeOf(q.form) === "DO" ? { grey: true, title: "The controller switches it: its terminals say whether it takes a contact or a voltage" } : {}),
            ...(q.form === "comms" && c.key === "signal" && !x.text ? { ghost: "any", title: "What it speaks: left open, each plant's own to pick" } : {}),
            ...(!x.text && c.key !== "point" && !(c.key === "signal" && q.form === "comms") && !(c.key === "terminals" && q.form === "comms") ? { ghost: GHOST[c.key], dot: { level: "todo" as const, title: { type: "Pick its IO type", signal: "Pick its signal", terminals: "Its terminals, each with what it does" }[c.key as "type"] ?? "" } } : {}),
          };
        }
        return { id: q.name, n: i + 1, cells };
      }),
      empty: { hint: "", cols: Object.fromEntries(COLS.map((c) => [c.key, GHOST[c.key] ?? ""])), ghost: GHOST },
    },
  ]);
  const TYPES = ["DI", "DO", "AI", "AO", "PWR", "COMMS"];
  const WAYS = [...(["supply-in", "supply-out", "supply-io", "through"] as const).map((f) => powerSignal(f, undefined))];
  function choices(row: GRow, c: string): GChoices | undefined {
    const q = points.find((x) => x.name === row.id);
    if (!q || c === "point") return undefined;
    if (c === "type") return { strict: true, list: TYPES.map((text) => ({ text, says: typeSays(text), tone: text.toLowerCase() })) };
    if (c === "signal" && q.form === "comms") return { list: protocolsBy().map((text) => ({ text, says: choiceSays(p, "signal", text, { type: "COMMS" }), group: protocolGroup(text) })) };
    if (c === "terminals") return { head: "The usual sets, or type your own: EN=Input", list: termSetsOf(p, it, q) };
    // Which way alone (E797): its voltage is said once, under *Power*.
    if (c === "signal" && ioTypeOf(q.form) === "PWR") return { strict: true, list: WAYS.map((text) => ({ text })) };
    const list = optionsOf(p, rowOf(q.name), c as PCol).map((text) => ({ text, says: choiceSays(p, c as PCol, text, { type: ioWord(q.form) }) }));
    return list.length ? { list } : undefined;
  }
  const editable = (row: GRow, c: string) => {
    const q = points.find((x) => x.name === row.id);
    return !!q && !(c === "signal" && ioTypeOf(q.form) === "DO");
  };
  /** A point's cell set: a comms port by its IO type, which Equipment's grid has no row for. */
  function put(x: Project, name: string, c: string, v: string): void {
    const q = standItem(x).points?.find((y) => y.name === name);
    if (c === "type" && q?.form === "comms" && v.trim().toUpperCase() !== "COMMS") updateDesignPoint(x, STAND, name, { form: "none" as PointForm });
    setCell(x, rowOf(name), c as PCol, v);
  }
  function oncommit(row: GRow, c: string, v: string): string | void {
    if (v === row.cells[c]?.text && !row.cells[c]?.wrong) return;
    const to = v.trim();
    if (c === "point" && !to) return editor.flash("A point needs a name. Delete takes the row away");
    if (run((x) => put(x, row.id, c, v), c === "point" ? { from: row.id, to } : undefined)) return c === "point" ? to : row.id;
  }
  /** A row more: named, or its first free number, with the cell typed in it. */
  function addPoint(c: string, v: string): string | undefined {
    let name = "";
    const ok = run((x) => {
      name = addDesignPoint(x, STAND, c === "point" && v.trim() ? { name: v.trim() } : {}).name;
      if (c !== "point") put(x, name, c, v);
    });
    return ok ? name : undefined;
  }
  let grid: DataGrid | undefined = $state();
  function newPoint() {
    const name = addPoint("point", "");
    if (name) void tick().then(() => grid?.editAt(name, "point"));
  }
  const many = (rows: GRow[], c: string, v: string) => void run((x) => rows.forEach((r) => editable(r, c) && put(x, r.id, c, v)));
  const each = (sets: { row: GRow; col: string; value: string }[]) => void run((x) => sets.forEach((s) => put(x, s.row.id, s.col, s.value)));
  const emptyChoices = (c: string): GChoices | undefined => (c === "type" ? { strict: true, list: TYPES.map((text) => ({ text, says: typeSays(text) })) } : undefined);

  /**
   * Cells pasted, from here or from Equipment, whose columns these are, land as any grid's do (`landing`); past the last row,
   * and whole rows from another device's, a point more each, one named as a point here is given a name of its own.
   */
  function onpaste(_text: string, at: PasteAt) {
    const { sets, past, keys } = landing(at);
    const more = linesOf(past, keys);
    // Its type before its signal and terminals, which are read by it; its name last, as its row's found by it.
    const order = ["type", "signal", "terminals", "point"];
    const mine = sets.filter((s) => s.value).sort((a, b) => order.indexOf(a.col) - order.indexOf(b.col));
    if (!mine.length && !more.length) return;
    run((x) => {
      for (const c of at.cut ?? []) put(x, c.row.id, c.col, c.value);
      for (const s of mine) if (editable(s.row, s.col)) put(x, s.row.id, s.col, s.value);
      for (const v of more) {
        const have = standItem(x).points ?? [];
        const name = addDesignPoint(x, STAND, v.point && !have.some((q) => q.name === v.point) ? { name: v.point } : {}).name;
        for (const k of order) if (k !== "point" && v[k]) put(x, name, k, v[k]!);
      }
    });
  }

  /** Its points from the plant that's it, for a device made before it had any. */
  const offer = $derived(part === "points" && !points.length && mine ? pointsFromPlant(editor.project, dev as ProjectDevice) : undefined);
</script>

<!-- The page's keys stay the page's: what's pressed in a grid is the grid's. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
{#if part === "terminals"}
  <TermsGrid {editor} project={p} item={it} run={(fn) => run(fn)} store="device.terminals" undoes={mine} />
{:else}
<div class="embed" style:height="{54 + points.length * 26}px" onkeydown={(e) => e.key !== "Escape" && e.stopPropagation()}>
    <DataGrid
      bind:this={grid}
      groups={pointRows}
      cols={COLS}
      label="Its points"
      store="device.points"
      fitted
      {editable}
      {choices}
      {oncommit}
      oncommitmany={many}
      onsetmany={each}
      onempty={(_g, c, v) => addPoint(c, v)}
      onuse={(row, c, meant) => void run((x) => put(x, row.id, c, meant))}
      onadd={newPoint}
      {emptyChoices}
      ondeleterows={(rows) => void run((x) => rows.forEach((r) => deleteDesignPoint(x, STAND, r.id)))}
      onmove={(rows, dir) => void run((x) => movePoints(x, rows.map((r) => r.id), dir))}
      {onpaste}
      flash={(s) => editor.flash(s)}
      undo={mine ? () => editor.undo() : undefined}
      redo={mine ? () => editor.redo() : undefined}
    />
</div>
{/if}
{#if offer}
  <p class="offer">{plantLabel(offer.plant)} has {offer.points.map((q) => `${q.name} ${typeOf(offer.plant, q)}`.trim()).join(", ")}. <button type="button" class="link" onclick={() => onset({ terminals: dev.terminals ?? [], points: offer.points })}>Use {offer.points.length === 1 ? "it" : "them"} here</button></p>
{/if}

<style>
  .embed {
    display: flex;
    max-height: 460px;
    overflow: hidden;
  }
  /* A few rows need no foot of keys: a right-click has them. */
  .embed :global(.foot) {
    display: none;
  }
  .offer {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .link {
    border: none;
    background: none;
    padding: 0;
    color: var(--accent);
  }
</style>
