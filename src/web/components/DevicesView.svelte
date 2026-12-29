<script lang="ts">
  import { Opened } from "../opened.svelte";
  import { tick as settled, untrack, type Snippet } from "svelte";
  /**
   * Design's *Parts* (v0.8 E265, once Design's Devices view, v0.5 A70): everything drawn that needs a device, grouped by
   * kind (plant has its own list, *Plant*), as a data grid alone since v0.9 E473 (a list and a fly-out before). A device
   * is picked in a row's drop-down cell, for the rows picked with it too, or at the view's right; the part picked shows
   * its device there. Parts are made and deleted in Draft only; the devices themselves are in the Devices window (E266).
   */
  import { DEVICE_GROUPS, deviceRows, rowLeft, rowNeedsDevice, rowPlaced, whyNot, type DeviceRow } from "../../core/devicerows";
  import type { ProjectDevice } from "../../core/devices";
  import { deviceLibrary } from "../devices.svelte";
  import { giveOffer, offersOf, type Offer } from "../newdevice";
  import { setTagLocks, updateElementAnywhere } from "../../core/ops";
  import { gridFootKeys } from "../keys";
  import DataGrid, { type GChoices, type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import { markOf, type Mark } from "../checkdots";
  import { elementFlags } from "../checkdots";
  import type { Editor } from "../editor.svelte";
  import DesignList, { type ListGroup } from "./DesignList.svelte";
  import { natural } from "../../core/plantsort";
  import { stripPlacedSaid, stripsPlaced, type StripPlaced } from "../../core/termtable";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  /** Every row but plant, which is Equipment's *Plant* list (v0.8 E265). */
  const every = $derived(deviceRows(editor.project).filter((r) => r.group !== "plant"));
  /** Find, and *No device* or *Not placed* (v0.8 E265). */
  let q = $state("");
  let filter = $state("");
  /** Check's dot on a part (v0.8 E348): a finding that picks it. */
  const flags = $derived(elementFlags(editor.findings));
  const flagOf = (r: DeviceRow) => (r.key.startsWith("el:") ? flags.get(r.key.slice(3)) : undefined);
  /**
   * Its row's mark, the one every list has (v0.9 E326; E68, E131's `markOf()`): *1*, amber, with no device yet; a finding
   * in its colour; *!* where Check's is all that's left. Before E326 a part's was a plain dot, its device *● none yet*.
   */
  function markFor(r: DeviceRow): Mark | undefined {
    const f = flagOf(r);
    const id = r.key.startsWith("el:") ? r.key.slice(3) : "";
    const said = f ? editor.findings.filter((x) => x.level !== "info" && (x.ids ?? []).includes(id)).map((x) => x.message).join("\n") : "";
    return markOf(rowLeft(r) ? 1 : 0, rowLeft(r) ? ["No device yet: pick one in its Device cell, or at the right"] : [], f ? { level: f, said } : undefined);
  }
  /**
   * Its terminal strips (v0.9 E411, ruled 13:27): a row each, how many of its numbers are placed on its blocks and the
   * rails it's on (*15 of 17 placed, rail 5*), with *Terminals…* when it's picked; no device is picked for one.
   */
  const strips = $derived(stripsPlaced(editor.project));
  const stripLeft = (s: StripPlaced) => s.numbers - s.placed;
  const stripsShown = $derived(
    strips.filter((s) => {
      if (filter === "nodevice" || filter === "check") return false;
      if (filter === "notplaced" && !stripLeft(s)) return false;
      const t = q.trim().toLowerCase();
      return !t || [s.strip, stripPlacedSaid(s)].join(" ").toLowerCase().includes(t);
    }),
  );
  const counts = $derived({ nodevice: every.filter(rowLeft).length, notplaced: every.filter((r) => !rowPlaced(editor.project, r.key)).length + strips.filter(stripLeft).length, check: every.filter((r) => flagOf(r)).length });
  const rows = $derived(
    every.filter((r) => {
      if (filter === "nodevice" && !rowLeft(r)) return false;
      if (filter === "notplaced" && rowPlaced(editor.project, r.key)) return false;
      if (filter === "check" && !flagOf(r)) return false;
      const t = q.trim().toLowerCase();
      return !t || [r.tag, r.what, r.type, r.device?.name ?? ""].join(" ").toLowerCase().includes(t);
    }),
  );
  const left = $derived(every.filter(rowLeft).length);
  /**
   * Parts as the plant list (v0.9 E367): *Sort by* its tag, what it is or its device, the same again reversing it; kept
   * on this machine, never in the project. Its kinds are its headings. (*Compact*, E363's, went with v0.9 E428.)
   */
  const PREFS = "ferrule.partsList";
  const SORTS = [
    { key: "tag", label: "Tag", hint: "By its tag, numbers as numbers" },
    { key: "what", label: "What it is", hint: "By what it is, then its tag" },
    { key: "device", label: "Device", hint: "By its device, none first, then its tag" },
  ] as const;
  type Prefs = { sort: string; desc: boolean };
  function loadPrefs(): Prefs {
    try {
      const v = JSON.parse(localStorage.getItem(PREFS) ?? "{}");
      return { sort: SORTS.some((x) => x.key === v.sort) ? v.sort : "tag", desc: v.desc === true };
    } catch {
      return { sort: "tag", desc: false };
    }
  }
  let prefs: Prefs = $state(loadPrefs());
  function savePrefs() {
    try {
      localStorage.setItem(PREFS, JSON.stringify(prefs));
    } catch {
      /* kept for this session only */
    }
  }
  const sortBy = (k: string) => ((prefs = { ...prefs, desc: prefs.sort === k ? !prefs.desc : false, sort: k }), savePrefs());
  function order(a: DeviceRow, b: DeviceRow): number {
    const by = prefs.sort === "what" ? natural(a.what, b.what) : prefs.sort === "device" ? natural(a.device?.name ?? "", b.device?.name ?? "") : 0;
    const n = by || natural(a.tag, b.tag);
    return prefs.desc ? -n : n;
  }
  // Its kinds in alphabetical order (v0.9 E469, ruled 16:56).
  const groups = $derived([...DEVICE_GROUPS].sort((a, b) => a.label.localeCompare(b.label)).map((g) => ({ ...g, rows: rows.filter((r) => r.group === g.key).sort(order) })).filter((g) => g.rows.length));

  /** Its groups for the parent list's head (v0.9 E383): *Expand all* reads their keys. Its rows are the grid's (v0.9 E473). */
  const listGroups: ListGroup[] = $derived([...groups.map((g) => ({ key: g.key, tickable: false, rows: [] })), ...(stripsShown.length ? [{ key: "strips", tickable: false, rows: [] }] : [])]);
  /** Its groups opened (v0.9 E469, P24): every kind folded when it opens. Not saved. */
  const open = new Opened();

  /**
   * Parts as a data grid alone (v0.9 E473, ruled 25 Dec 2026, 16:58 and 16:59, on mock-up 09): a part a row, its tag,
   * kind, label and device, and Check's mark, grouped by kind, folded to start (E469); no list and no fly-out, its rows
   * picked as the Table's and Equipment's grids pick, with no tick boxes. Its device is a drop-down cell, set as any cell
   * is (several picked take it at once, E467); the part picked shows its device at the view's right (`PartPage`).
   */
  const COLS: GCol[] = [
    { key: "tag", label: "Tag", w: 90 },
    { key: "kind", label: "Kind", w: 130 },
    { key: "label", label: "Label", w: 140 },
    { key: "device", label: "Device", w: 170, drop: true },
  ];
  /** The parts whose tags are fixed (v0.9 E507), by their row's key. */
  const fixedTags = $derived(new Set(editor.project.pages.flatMap((pg) => pg.elements.filter((e) => e.params.locked === true).map((e) => `el:${e.id}`))));
  /** Its label, as it reads: what its row says after its kind. */
  const labelOf = (r: DeviceRow) => (r.what.startsWith(`${r.type} · `) ? r.what.slice(r.type.length + 3) : "");
  /** A part's own label as it's kept, by its row's key (v0.9 E595): what its cell's editor starts with. */
  const ownLabels = $derived(new Map<string, string>(editor.project.pages.flatMap((pg) => pg.elements.map((e): [string, string] => [`el:${e.id}`, e.label]))));
  /** Its mark the little dot (ruled 16:59: a row with an outstanding warning, E468's dot), its why on hover. */
  const gmark = (m: Mark | undefined) => (m ? { mark: { level: m.level === "error" ? ("error" as const) : ("warning" as const), n: Number(m.text) || 1, title: m.said, dot: true } } : {});
  const partRow = (r: DeviceRow): GRow => ({
    id: r.key,
    cells: {
      // A fixed tag's flag before it (v0.9 E507), as the Table's.
      tag: { text: r.tag || "–", strong: true, ...(fixedTags.has(r.key) ? { fixed: true } : {}) },
      kind: { text: r.type },
      // Edited in its cell (v0.9 E595), as the Table's: its editor starts with the label as it's kept.
      label: { text: labelOf(r) || "–", ...(labelOf(r) ? {} : { faint: true }), ...(ownLabels.has(r.key) && ownLabels.get(r.key) !== labelOf(r) ? { editValue: ownLabels.get(r.key) } : {}) },
      // An earth bar needs none (v0.9 E213): its size is worked out.
      device: r.device ? { text: r.device.name } : rowLeft(r) ? { text: "none yet", faint: true } : { text: "by its size", grey: true, title: "Its size is worked out from its thread and its ways: a device is only for a bar of a size of its own" },
    },
    ...gmark(markFor(r)),
  });
  const stripRow = (st: StripPlaced): GRow => ({
    id: `strip:${st.strip}`,
    cells: { tag: { text: st.strip, strong: true }, kind: { text: "Terminal strip" }, label: { text: stripPlacedSaid(st) }, device: { text: "–", faint: true, title: "No device: its blocks are set up in the Terminals window" } },
    ...gmark(markOf(stripLeft(st), stripLeft(st) ? [`${stripLeft(st)} of its numbers on no block yet: place them in Terminals`] : [])),
  });
  const gridGroups = $derived<GGroup[]>([
    ...groups.map((g) => {
      // Its heading as the list's was (v0.9 E383): its kind and count, what's left at its right, red only for an error.
      const gleft = g.rows.filter(rowLeft).length;
      const right = gleft ? { right: { text: `${gleft} left`, level: g.rows.some((r) => flagOf(r) === "error") ? ("error" as const) : ("warning" as const) } } : {};
      return { key: g.key, head: { label: `${g.label} (${g.rows.length})`, sub: "", ...right }, folded: open.folded(g.key), rows: g.rows.map(partRow) };
    }),
    ...(stripsShown.length
      ? [{ key: "strips", head: { label: `Terminal strips (${stripsShown.length})`, sub: "", ...(stripsShown.some(stripLeft) ? { right: { text: `${stripsShown.reduce((a, x) => a + stripLeft(x), 0)} not placed`, level: "warning" as const } } : {}) }, folded: open.folded("strips"), rows: stripsShown.map(stripRow) }]
      : []),
  ]);
  const rowOf = (id: string) => every.find((r) => r.key === id);
  /**
   * What you set is edited in its cell (v0.9 E595, ruled 28 Dec 2026, 07:07): a part's device, and its label as the Table
   * edits it. Its tag is Renumber's (R53) and its kind is its own; a strip's, a pan assembly's, an earth bar's, a plant's
   * and a module's rows have no label of their own to edit.
   */
  const labelled = (id: string) => ownLabels.has(id);
  const editable = (row: GRow, col: string) => (col === "device" && !!rowOf(row.id) && rowNeedsDevice(rowOf(row.id)!)) || (col === "label" && labelled(row.id));
  /** A label given to the parts picked (v0.9 E595), as the Table's *Label*: one undo. */
  function labelTo(ids: string[], label: string) {
    const keys = ids.filter(labelled);
    if (keys.length) editor.apply((p) => keys.forEach((k) => updateElementAnywhere(p, k.slice(3), { label })));
  }
  /** A device cell's list (v0.9 E225's offer): the project's and the library's that suit it, *none yet* first. */
  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  $effect(() => {
    if (useLib) void deviceLibrary.load();
  });
  function offers(id: string): Offer[] {
    const r = rowOf(id);
    const k = r?.suits.filter(Boolean)[0] ?? "";
    if (!r || !k) return [];
    return offersOf(editor.project, useLib && deviceLibrary.loaded ? deviceLibrary.list : [], k).filter((o) => !whyNot(editor.project, [r], o.d as ProjectDevice));
  }
  const choices = (row: GRow, col: string): GChoices | undefined => (col === "device" ? { list: [{ text: "none yet" }, ...offers(row.id).map((o) => ({ text: o.d.name, ...(o.lib ? { says: "library" } : {}) }))] } : undefined);
  /** A device given in its cell, to the rows picked with it too (E467): the project's or the library's, one undo. */
  function giveTo(ids: string[], name: string) {
    const keys = ids.filter((id) => !!rowOf(id) && rowNeedsDevice(rowOf(id)!));
    if (!keys.length) return;
    const none = !name.trim() || /^none( yet)?$/i.test(name.trim());
    const o = none ? null : offers(keys[0]!).find((x) => x.d.name.toLowerCase() === name.trim().toLowerCase());
    if (!none && !o) return editor.flash(`No device that suits it is called “${name.trim()}”`);
    giveOffer(editor, keys, o ?? null, (id) => deviceLibrary.get(id));
  }
  /**
   * A device's name pasted into its *Device* cells (v0.9 E511, as the Table's): one name into every part picked, or a
   * column of names down from the cell pasted at; each given where it fits the part, as its drop-down offers it, the toast
   * saying how many weren't taken and why. A label pasted into *Label* cells the same way (v0.9 E595).
   */
  let pickedKeys: string[] = [];
  function onpaste(text: string, at: { row?: GRow; col: string }) {
    if (at.col !== "device" && at.col !== "label") return editor.flash("Nothing pasted: only a part's Label and Device are set here");
    const names = text.replace(/\r/g, "").replace(/\n$/, "").split("\n").map((l) => (l.split("\t")[0] ?? "").trim());
    const order = gridGroups.flatMap((g) => (g.folded ? [] : g.rows.map((r) => r.id)));
    const targets: { id: string; name: string }[] =
      names.length === 1 ? pickedKeys.map((id) => ({ id, name: names[0]! })) : at.row ? names.map((name, i) => ({ id: order[order.indexOf(at.row!.id) + i] ?? "", name })).filter((t) => t.id) : [];
    // A label pasted (v0.9 E595): into every part picked, or down from the cell pasted at, as the Table's; one undo.
    if (at.col === "label") {
      const sets = targets.filter((t) => labelled(t.id));
      if (!sets.length) return editor.flash("Nothing pasted: no part picked takes a label");
      editor.apply((p) => sets.forEach((t) => updateElementAnywhere(p, t.id.slice(3), { label: t.name })));
      return editor.flash(`Pasted into ${sets.length} cell${sets.length === 1 ? "" : "s"}`);
    }
    const gives = new Map<string, { o: Offer | null; ids: string[] }>();
    let notFit = 0;
    for (const t of targets) {
      const r = rowOf(t.id);
      if (!r || !rowNeedsDevice(r)) continue;
      const none = !t.name || /^none( yet)?$/i.test(t.name);
      const o = none ? null : (offers(t.id).find((x) => x.d.name.toLowerCase() === t.name.toLowerCase()) ?? undefined);
      if (o === undefined) {
        notFit++;
        continue;
      }
      const k = o?.id ?? "";
      gives.set(k, { o, ids: [...(gives.get(k)?.ids ?? []), t.id] });
    }
    for (const g of gives.values()) giveOffer(editor, g.ids, g.o, (id) => deviceLibrary.get(id));
    const n = [...gives.values()].reduce((a, g) => a + g.ids.length, 0);
    const why = notFit ? `${notFit} not taken: no device by that name suits ${notFit === 1 ? "it" : "them"}` : "";
    editor.flash(n ? `Pasted into ${n} cell${n === 1 ? "" : "s"}${why ? `; ${why}` : ""}` : `Nothing pasted${why ? `: ${why}` : ": no part picked takes it"}`);
  }
  /** Several cells set at once (v0.9 E528's *Clear*, a replace, a fill): each label its own, each device given to its rows. */
  function onsetmany(sets: { row: GRow; col: string; value: string }[]) {
    // Labels each their own (a replace, a fill, a clear: v0.9 E595), one undo; then the devices.
    const labels = sets.filter((x) => x.col === "label" && labelled(x.row.id));
    if (labels.length) editor.apply((p) => labels.forEach((x) => updateElementAnywhere(p, x.row.id.slice(3), { label: x.value })));
    const devs = sets.filter((x) => x.col === "device");
    for (const v of [...new Set(devs.map((x) => x.value))]) giveTo(devs.filter((x) => x.value === v).map((x) => x.row.id), v);
  }
  /** Its right-click menu's own items (v0.9 E528, as the Table's): *Fix tag* and *Unfix* for the parts picked. */
  const menuItems = (p: GPick) => {
    const ids = [...new Set(p.rows.map((x) => x.row.id))].filter((k) => k.startsWith("el:")).map((k) => k.slice(3));
    return ids.length ? [{ label: "Fix tag", run: () => editor.apply((pr) => setTagLocks(pr, ids, true)), title: "Renumber leaves the tags picked as they are" }, { label: "Unfix", run: () => editor.apply((pr) => setTagLocks(pr, ids, false)), title: "Renumber can number them again" }] : [];
  };
  const commit = (row: GRow, col: string, value: string) => (col === "device" ? giveTo([row.id], value) : col === "label" ? labelTo([row.id], value) : undefined);
  const commitMany = (rs: GRow[], col: string, value: string) => (col === "device" ? giveTo(rs.map((r) => r.id), value) : col === "label" ? labelTo(rs.map((r) => r.id), value) : undefined);

  /**
   * What's picked in the grid is what the view's right shows (v0.9 E473): one part, its device; several, one device for
   * them all; a strip, its page. Picked as a spreadsheet picks; nothing here ticks.
   */
  let grid: { pickRow: (id: string) => void; pickRows: (ids: string[]) => void } | undefined = $state();
  let gridKey = "";
  /** The parts the grid last said were picked: several picked from outside it (*Like these*) are picked in it too. */
  let gridTicks: string[] = [];
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
  function onpick(p: GPick) {
    const keys = [...new Set(p.rows.map((x) => x.row.id))];
    pickedKeys = keys.filter((k) => !k.startsWith("strip:"));
    if (!keys.length) return;
    gridKey = keys[0]!;
    const parts = keys.filter((k) => !k.startsWith("strip:"));
    if (parts.length > 1) {
      gridTicks = parts;
      if (!same(editor.deviceTicks, parts)) editor.deviceTicks = parts;
      return;
    }
    const k = keys[0]!;
    if (editor.designPick.row !== k || editor.designPick.plant.length) editor.designPick = { plant: [], row: k };
    const t = k.startsWith("strip:") ? [] : [k];
    gridTicks = t;
    if (!same(editor.deviceTicks, t)) editor.deviceTicks = t;
  }
  /** Several picked from outside the grid (*Like these*, at its right): their kinds opened, their rows picked in it. */
  $effect(() => {
    const t = editor.deviceTicks;
    untrack(() => {
      if (t.length < 2 || same(t, gridTicks)) return;
      gridTicks = t;
      for (const g of new Set(t.map((k) => every.find((r) => r.key === k)?.group))) if (g) open.open(g);
      void settled().then(() => grid?.pickRows(t));
    });
  });
  /** The pick in sight (v0.9 E336): a part picked from outside the grid opens its kind and is picked there. */
  $effect(() => {
    const key = editor.designPick.row;
    untrack(() => {
      if (!key || key === gridKey) return;
      const row = every.find((r) => r.key === key);
      // A filter hiding its row is cleared, saying so (v0.9 E336, ruled 22 Dec 2026).
      if (row && !rows.includes(row) && (filter || q.trim())) {
        filter = "";
        q = "";
        editor.flash(`Filter cleared to show ${row.tag || row.what}`);
      }
      const g = key.startsWith("strip:") ? "strips" : row?.group;
      if (g) open.open(g);
      void settled().then(() => grid?.pickRow(key));
    });
  });
  // Picks for rows that have gone (a part deleted) drop off.
  $effect(() => {
    const keys = new Set(every.map((r) => r.key));
    if (editor.deviceTicks.some((k) => !keys.has(k))) editor.deviceTicks = editor.deviceTicks.filter((k) => keys.has(k));
  });
  // Its keys along its foot, as every grid's (v0.9 E512, R41: `keys.ts`'s rows).
  const footKeys = gridFootKeys();
</script>

<!-- On the one parent list (v0.9 E383), as Equipment's is: its head, search and chips are DesignList's; its rows are a
     data grid alone (v0.9 E473), as Equipment's *Grid* is, in the list's place. -->
<DesignList
  {editor}
  name="Parts"
  groups={listGroups}
  columns={["Tag", "Kind", "Device", "Check"]}
  chips={[
    { key: "", label: "All" },
    { key: "nodevice", label: `No device ${counts.nodevice}` },
    { key: "notplaced", label: `Not placed ${counts.notplaced}` },
    { key: "check", label: `Check ${counts.check}`, title: "Check flags them" },
  ]}
  bind:filter
  bind:q
  placeholder="Find a part…"
  {prefs}
  sorts={SORTS}
  onsort={sortBy}
  folded={open.folded}
  onfold={open.toggle}
  onfoldall={open.all}
>
  {#snippet head()}
    <!-- Parts' own, from the bar (v0.8 E348): with the list they act on. -->
    {#if actions}{@render actions()}{/if}
  {/snippet}
  {#snippet find()}
    <span class="hint">{left} left of {every.length}</span>
  {/snippet}
  {#snippet body()}
    {#if !every.length && !strips.length}
      <p class="hint pad">Nothing yet. Parts show here once they're drawn in Draft, modules once they're made.</p>
    {:else if !rows.length && !stripsShown.length}
      <p class="hint pad">Nothing matches.</p>
    {:else}
      <div class="pgrid">
        <DataGrid bind:this={grid} groups={gridGroups} cols={COLS} label="Parts" {editable} {choices} oncommit={commit} oncommitmany={commitMany} onfold={open.toggle} {onpick} markHead="Check" {footKeys} count="{every.length} part{every.length === 1 ? '' : 's'}" {onpaste} {menuItems} {onsetmany} undo={() => editor.undo()} redo={() => editor.redo()} flash={editor.flash} />
      </div>
    {/if}
  {/snippet}
</DesignList>

<style>
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 10px 12px;
    margin: 0;
  }
  /* The grid in the list's place (v0.9 E473): its height the list's, scrolling in itself. */
  .pgrid {
    display: flex;
    flex: 1;
    min-height: 0;
    min-width: 0;
  }
</style>
