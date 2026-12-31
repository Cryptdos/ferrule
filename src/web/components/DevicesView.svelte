<script lang="ts">
  import { tick as settled, untrack } from "svelte";
  /**
   * Design's *Parts* (v0.8 E265, once Design's Devices view, v0.5 A70): everything drawn that needs a device, grouped by
   * kind (plant has its own list, *Plant*), as a data grid alone since v0.9 E473 (a list and a fly-out before). A device
   * is picked in a row's drop-down cell, for the rows picked with it too, or at the view's right; the part picked shows
   * its device there. Parts are made and deleted in Draft only; the devices themselves are in the Devices window (E266).
   */
  import { deviceRows, rowTarget, rowLeft, rowNeedsDevice, rowPlaced, whyNot, type DeviceRow } from "../../core/devicerows";
  import type { ProjectDevice } from "../../core/devices";
  import { deviceLibrary } from "../devices.svelte";
  import { newDevice as newDeviceOf } from "../newdevice";
  import { giveOffer, giveOffers, offersOf, type Offer } from "../newdevice";
  import { setTagLocks, updateElementAnywhere } from "../../core/ops";
  import { gridFootKeys } from "../keys";
  import DataGrid, { type GChoices, type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import { markOf, type Mark } from "../checkdots";
  import { elementFlags } from "../checkdots";
  import type { Editor } from "../editor.svelte";
  import { landing, type PasteAt } from "../pastecells";
  import GridShell from "./GridShell.svelte";
  import GroupBy from "./GroupBy.svelte";
  import PartPage from "./PartPage.svelte";
  import { address } from "../../core/xref";
  import { resolveFields } from "../../core/fields";
  import { natural } from "../../core/plantsort";
  import { drivenText, partDiffers } from "../../core/drives";
  import { stripPlacedSaid, stripsPlaced, type StripPlaced } from "../../core/termtable";

  let { editor }: { editor: Editor } = $props();

  /** Every row but plant, which is Equipment's *Plant* list (v0.8 E265). */
  const every = $derived(deviceRows(editor.project).filter((r) => r.group !== "plant"));
  /** Only what no column says by itself (30 Dec 2026, 11:42): no device's on *Device*, not placed on *In the panel*. */
  let quick: string[] = $state([]);
  const has = (k: string) => quick.includes(k);
  let panel = $state(true);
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
      return !has("differs") && !has("check");
    }),
  );
  const elsById = $derived(new Map(editor.project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const))));
  /** How it's drawn otherwise than its device has it, in words: its Device cell's corner says it. */
  const diffsOf = (r: DeviceRow) => { const el = r.device && r.key.startsWith("el:") ? elsById.get(r.key.slice(3)) : undefined; return el ? partDiffers(editor.project, el).map((x) => `${x.drive.label}: drawn ${drivenText(x.own)}, ${drivenText(x.value)} on ${r.device!.name}`) : []; };
  const differs = (r: DeviceRow) => diffsOf(r).length > 0;
  const counts = $derived({ differs: every.filter(differs).length, check: every.filter((r) => flagOf(r)).length });
  const rows = $derived(
    every.filter((r) => {
      if (has("differs") && !differs(r)) return false;
      return !has("check") || !!flagOf(r);
    }),
  );
  /** Parts as one table (E705): a part a row, its kind a column, sorted and filtered from the columns' heads. */
  const list = $derived([...rows].sort((a, b) => natural(a.tag, b.tag)));
  /** The labelled section of its sheet each part's drawn in, the smallest it's in. */
  const sectionOf = $derived(
    new Map(
      editor.project.pages.flatMap((pg) => {
        const secs = pg.sections.filter((s) => s.label.trim()).sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]);
        return secs.length ? pg.elements.flatMap((e): [string, string][] => { const s = secs.find((x) => e.pos[0] >= x.rect[0] && e.pos[0] <= x.rect[0] + x.rect[2] && e.pos[1] >= x.rect[1] && e.pos[1] <= x.rect[1] + x.rect[3]); return s ? [[e.id, resolveFields(s.label, editor.project, { page: pg })]] : []; }) : [];
      }),
    ),
  );
  const COLS: GCol[] = $derived([
    { key: "tag", label: "Tag", w: 130 },
    { key: "kind", label: "Kind", w: 160 },
    { key: "label", label: "Label", w: 240 },
    { key: "device", label: "Device", w: 200, drop: true },
    { key: "drawn", label: "Drawn", w: 100 },
    ...(sectionOf.size ? [{ key: "section", label: "Section", w: 160 }] : []),
    { key: "placed", label: "In the panel", w: 110 },
  ]);
  /** *Group by* (E761, ruled 30 Dec 2026, 15:55): what each choice puts under its headings; where it's drawn, by its sheet. */
  const BY = $derived([{ key: "", label: "Nothing" }, { key: "kind", label: "Kind" }, { key: "device", label: "Device" }, { key: "drawn", label: "Sheet" }, ...(sectionOf.size ? [{ key: "section", label: "Section" }] : []), { key: "placed", label: "In the panel" }]);
  const sheetName = $derived(new Map(editor.project.pages.filter((p) => !p.ga).map((p) => [String(p.number), `Sheet ${p.number}${p.title ? ` · ${resolveFields(p.title, editor.project, { page: p })}` : ""}`])));
  const bucket = (r: GRow, col: string) => { const t = r.cells[col]?.text ?? ""; return col === "drawn" ? (sheetName.get(t.split("-")[0]!) ?? "") : col === "placed" ? t || "Not placed yet" : t; };
  const sheetOf = $derived(new Map(editor.project.pages.filter((p) => !p.ga).flatMap((p) => p.elements.map((e): [string, string] => [e.id, address(p, e.pos)]))));
  function drawnAt(key: string) {
    const id = rowTarget(editor.project, key);
    const n = id ? sheetOf.get(id) : undefined;
    return id && n !== undefined ? { id, n } : undefined;
  }
  /** The parts whose tags are fixed (v0.9 E507), by their row's key. */
  const fixedTags = $derived(new Set(editor.project.pages.flatMap((pg) => pg.elements.filter((e) => e.params.locked === true).map((e) => `el:${e.id}`))));
  /** Its label, as it reads: what its row says after its kind. */
  const labelOf = (r: DeviceRow) => (r.what.startsWith(`${r.type} · `) ? r.what.slice(r.type.length + 3) : "");
  /** A part's own label as it's kept, by its row's key (v0.9 E595): what its cell's editor starts with. */
  const ownLabels = $derived(new Map<string, string>(editor.project.pages.flatMap((pg) => pg.elements.map((e): [string, string] => [`el:${e.id}`, e.label]))));
  /** Its mark the little dot (ruled 16:59: a row with an outstanding warning, E468's dot), its why on hover. */
  const gmark = (m: Mark | undefined) => (m ? { mark: { level: m.level === "error" ? ("error" as const) : ("warning" as const), n: Number(m.text) || 1, title: m.said, dot: true } } : {});
  const checkDot = (r: DeviceRow) => { const l = flagOf(r); return l ? { dot: { level: l, title: markFor(r)?.said ?? "" } } : {}; };
  const partRow = (r: DeviceRow): GRow => ({
    id: r.key,
    cells: {
      // A fixed tag's flag before it (v0.9 E507), as the Table's.
      tag: { text: r.tag, ...(r.tag ? {} : { ghost: "–" }), strong: true, ...(fixedTags.has(r.key) ? { fixed: true } : {}), ...checkDot(r) },
      kind: { text: r.type },
      // Edited in its cell (v0.9 E595), as the Table's: its editor starts with the label as it's kept.
      label: { text: labelOf(r), ...(labelOf(r) ? {} : { ghost: "–" }), ...(ownLabels.has(r.key) && ownLabels.get(r.key) !== labelOf(r) ? { editValue: ownLabels.get(r.key) } : {}) },
      // An earth bar needs none (v0.9 E213): its size is worked out.
      device: r.device ? { text: r.device.name, go: `Go to ${r.device.name}, in the Devices window`, ...(differs(r) ? { dot: { level: "differs" as const, title: [`Not as ${r.device.name} has it now:`, ...diffsOf(r), "Its Properties take the device's"].join("\n") } } : {}) } : rowLeft(r) ? { text: "", dot: { level: "todo", title: "No device yet: pick one, or New device…" } } : { text: "by its size", grey: true, title: "Its size is worked out from its thread and its ways: a device is only for a bar of a size of its own" },
      drawn: drawnAt(r.key) ? { text: drawnAt(r.key)!.n, go: "Go to it on the drawing" } : { text: "" },
      section: { text: sectionOf.get(drawnAt(r.key)?.id ?? "") ?? "" },
      placed: rowPlaced(editor.project, r.key) ? { text: "Placed" } : { text: "", dot: { level: "later", title: "Not placed in the panel yet" } },
    },
  });
  const stripRow = (st: StripPlaced): GRow => ({
    id: `strip:${st.strip}`,
    cells: { tag: { text: st.strip, strong: true }, kind: { text: "Terminal strip" }, label: { text: stripPlacedSaid(st) }, device: { text: "", ghost: "–", title: "No device: its blocks are set up in the Terminals window" } },
    ...gmark(markOf(stripLeft(st), stripLeft(st) ? [`${stripLeft(st)} of its numbers on no block yet: place them in Terminals`] : [])),
  });
  const gridGroups = $derived<GGroup[]>([{ key: "", rows: [...list.map(partRow), ...stripsShown.map(stripRow)] }]);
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
  const choices = (row: GRow, col: string): GChoices | undefined => (col === "device" ? { extra: { ...(rowOf(row.id)?.device ? { also: { text: `Go to ${rowOf(row.id)!.device!.name}`, says: "In the Devices window", run: () => editor.goToDevice(rowOf(row.id)!.device!.id) } } : {}), text: "New device…", says: pickedKeys.length > 1 ? `for the ${pickedKeys.length} picked` : "from this part", run: () => newDeviceOf(editor, pickedKeys.includes(row.id) ? pickedKeys : [row.id]) }, list: [{ text: "none yet" }, ...offers(row.id).map((o) => ({ text: o.d.name, ...(o.lib ? { says: "library" } : {}) }))] } : undefined);
  /** A device given in its cell, to the rows picked with it too (E467): the project's or the library's, one undo. */
  function giveTo(ids: string[], name: string) {
    const g = offered(ids, name);
    if (g) giveOffer(editor, g.keys, g.offer, (id) => deviceLibrary.get(id));
  }
  /** What a device's name is, for the parts of these that take one: *none yet* takes it off; one that suits none is said. */
  function offered(ids: string[], name: string): { keys: string[]; offer: Offer | null } | undefined {
    const keys = ids.filter((id) => !!rowOf(id) && rowNeedsDevice(rowOf(id)!));
    if (!keys.length) return undefined;
    const none = !name.trim() || /^none( yet)?$/i.test(name.trim());
    const o = none ? null : offers(keys[0]!).find((x) => x.d.name.toLowerCase() === name.trim().toLowerCase());
    if (o === undefined) return void editor.flash(`No device that suits it is called “${name.trim()}”`);
    return { keys, offer: o };
  }
  /**
   * A device's name pasted into its *Device* cells (v0.9 E511, as the Table's): one name into every part picked, or a
   * column of names down from the cell pasted at; each given where it fits the part, as its drop-down offers it, the toast
   * saying how many weren't taken and why. A label pasted into *Label* cells the same way (v0.9 E595).
   */
  let pickedKeys: string[] = [];
  function onpaste(_text: string, at: PasteAt) {
    const { lines } = at.read;
    const one = lines.length === 1 && lines[0]!.length === 1 ? lines[0]![0]!.trim() : undefined;
    // One name into every part picked; a column, or both, as any grid's lands, by the rows as they're seen.
    const landed = one === undefined ? landing(at) : undefined;
    const sets = one !== undefined ? pickedKeys.flatMap((id) => (at.picked?.cols ?? [at.col]).map((col) => ({ id, col, name: one }))) : landed!.sets.map((x) => ({ id: x.row.id, col: x.col as string, name: x.value }));
    const all = [...(at.cut ?? []).map((x) => ({ id: x.row.id, col: x.col, name: x.value })), ...sets];
    if (!all.some((x) => x.col === "device" || x.col === "label")) return landed?.same ? undefined : editor.flash("Nothing pasted: only a part's Label and Device are set here");
    // A label pasted (v0.9 E595), as the Table's; then the devices, each where it fits its part.
    const labels = all.filter((x) => x.col === "label" && labelled(x.id));
    const gives = new Map<string, { o: Offer | null; ids: string[] }>();
    let notFit = 0;
    for (const t of all) {
      const r = t.col === "device" ? rowOf(t.id) : undefined;
      if (!r || !rowNeedsDevice(r)) continue;
      const none = !t.name || /^(none( yet)?|–)$/i.test(t.name);
      const o = none ? null : (offers(t.id).find((x) => x.d.name.toLowerCase() === t.name.toLowerCase()) ?? undefined);
      if (o === undefined) {
        notFit++;
        continue;
      }
      const k = o?.id ?? "";
      gives.set(k, { o, ids: [...(gives.get(k)?.ids ?? []), t.id] });
    }
    if (labels.length || gives.size) giveOffers(editor, [...gives.values()].map((g) => ({ keys: g.ids, offer: g.o })), (id) => deviceLibrary.get(id), (p) => labels.forEach((t) => updateElementAnywhere(p, t.id.slice(3), { label: t.name })));
    const n = labels.length + [...gives.values()].reduce((a, g) => a + g.ids.length, 0);
    const why = notFit ? `${notFit} not taken: no device by that name suits ${notFit === 1 ? "it" : "them"}` : "";
    editor.flash(n ? `Pasted into ${n} cell${n === 1 ? "" : "s"}${why ? `; ${why}` : ""}` : `Nothing pasted${why ? `: ${why}` : ": no part picked takes it"}`);
  }
  /** Several cells set at once (v0.9 E528's *Clear*, a replace, a fill): each label its own, each device given to its rows. */
  function onsetmany(sets: { row: GRow; col: string; value: string }[]) {
    // Labels each their own (a replace, a fill, a clear: v0.9 E595), and the devices: one undo.
    const labels = sets.filter((x) => x.col === "label" && labelled(x.row.id));
    const devs = sets.filter((x) => x.col === "device");
    const gives = [...new Set(devs.map((x) => x.value))].flatMap((v) => offered(devs.filter((x) => x.value === v).map((x) => x.row.id), v) ?? []);
    if (labels.length || gives.length) giveOffers(editor, gives, (id) => deviceLibrary.get(id), (p) => labels.forEach((x) => updateElementAnywhere(p, x.row.id.slice(3), { label: x.value })));
  }
  /** Its right-click menu's own items (v0.9 E528, as the Table's): *Fix tag* and *Unfix* for the parts picked. */
  const menuItems = (p: GPick) => {
    const one = new Set(p.rows.map((x) => x.row.id)).size === 1 ? drawnAt(p.rows[0]!.row.id) : undefined;
    const go = { label: "Go to it on the drawing", run: () => one && editor.goTo(one.id), off: !one, title: p.rows.length > 1 ? "Several are picked: pick one to go to it" : one ? one.n : "Not on a sheet" };
    const ids = [...new Set(p.rows.map((x) => x.row.id))].filter((k) => k.startsWith("el:")).map((k) => k.slice(3));
    return ids.length ? [go, { label: "Fix tag", run: () => editor.apply((pr) => setTagLocks(pr, ids, true)), title: "Renumber leaves the tags picked as they are" }, { label: "Unfix", run: () => editor.apply((pr) => setTagLocks(pr, ids, false)), title: "Renumber can number them again" }] : [go];
  };
  const commit = (row: GRow, col: string, value: string) => (col === "device" ? giveTo([row.id], value) : col === "label" ? labelTo([row.id], value) : undefined);
  const commitMany = (rs: GRow[], col: string, value: string) => (col === "device" ? giveTo(rs.map((r) => r.id), value) : col === "label" ? labelTo(rs.map((r) => r.id), value) : undefined);

  /**
   * What's picked in the grid is what the view's right shows (v0.9 E473): one part, its device; several, one device for
   * them all; a strip, its page. Picked as a spreadsheet picks; nothing here ticks.
   */
  let gridOf: DataGrid | undefined = $state();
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
      void settled().then(() => gridOf?.pickRows(t));
    });
  });
  /** The pick in sight (v0.9 E336): a part picked from outside the grid opens its kind and is picked there. */
  $effect(() => {
    const key = editor.designPick.row;
    untrack(() => {
      if (!key || key === gridKey) return;
      const row = every.find((r) => r.key === key);
      // A filter hiding its row is cleared, saying so (v0.9 E336, ruled 22 Dec 2026).
      if (row && !rows.includes(row) && quick.length) {
        quick = [];
        editor.flash(`Filter cleared to show ${row.tag || row.what}`);
      }
      void settled().then(() => gridOf?.pickRow(key));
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

<GridShell
  store="parts"
  tests={[
    { key: "differs", label: "Differs", title: "Drawn otherwise than its device has it now: its Properties, or its page, take the device's", n: counts.differs },
    { key: "check", label: "Check", title: "Check has a warning or an error on it", n: counts.check },
  ]}
  bind:quick
  bind:panel
  onclear={() => ((quick = []), gridOf?.clearFilters())}
>
  {#snippet tools()}
    <GroupBy grid={gridOf} by={BY} />
  {/snippet}
  {#snippet grid()}
    {#if !every.length && !strips.length}
      <p class="hint pad">Nothing yet. Parts show here once they're drawn in Draft, modules once they're made.</p>
    {:else}
      <DataGrid bind:this={gridOf} groups={gridGroups} cols={COLS} label="Parts" store="parts" freeze="tag" groupBy="kind" {bucket} bucketName={(k) => (k === "drawn" ? "sheet" : undefined)} ondetails={() => (panel = !panel)} {editable} {choices} oncommit={commit} oncommitmany={commitMany} {onpick} {footKeys} count="{every.length} part{every.length === 1 ? '' : 's'}" {onpaste} {menuItems} {onsetmany} ongo={(row, c) => { if (c === "device") { const r = rowOf(row.id); return void (r?.device && editor.goToDevice(r.device.id)); } const d = drawnAt(row.id); if (d) editor.goTo(d.id); }} outOf={every.length + strips.length} undo={() => editor.undo()} redo={() => editor.redo()} flash={editor.flash} />
    {/if}
  {/snippet}
  {#snippet side()}<PartPage {editor} />{/snippet}
</GridShell>

<style>
  .hint {
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 10px 12px;
    margin: 0;
  }
</style>
