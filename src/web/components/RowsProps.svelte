<script lang="ts">
  /**
   * Several rows picked in the plant grid, as properties (E705): what the grid's columns hold, a property each, one value
   * where they share it, (mixed) where they differ; one change sets them all, as one undo. The one list a single row has,
   * in the grid's own order.
   */
  import type { GridOption, GridRow } from "../../core/grid";
  import { plantById } from "../../core/elementindex";
  import { choiceSays, protocolGroup } from "../../core/choicesays";
  import { type PlantItem } from "../../core/model";
  import { allDrawn, needsChannel } from "../../core/design";
  import { actualOf, optionsOf, setCell, protocolsBy, type PCol, type PRow } from "../../core/plantgrid";
  import { heldByDevice, heldCol, plantDiffersFromDevice, plantLabel, takeDeviceTerminals, tookAllText, updatePlant, type TookTerminals } from "../../core/ops";
  import { terminalsWithoutId } from "../../core/terminals";
  import { dropDevice } from "../heldsays";
  import { newDevice } from "../newdevice";
  import { suggestHere } from "../suggesthere";
  import type { Editor } from "../editor.svelte";
  import MarkPic from "./MarkPic.svelte";
  import PropGrid from "./PropGrid.svelte";

  let { editor, rows, order, col, moves, onsystems }: { editor: Editor; rows: PRow[]; /** The grid's columns, left to right, and its cell picked. */ order: PCol[]; col: PCol; moves: number; onsystems: (at: string) => void } = $props();

  const ids = $derived([...new Set(rows.map((r) => r.plant))]);
  const many = $derived(ids.map((id) => plantById(editor.project, id)).filter((p): p is PlantItem => !!p));
  /** A row a plant, for what's the plant's; and the rows with a point, for what's its point's. */
  const plants = $derived.by(() => {
    const first = new Map<string, PRow>();
    for (const r of rows) if (!first.has(r.plant)) first.set(r.plant, r);
    return ids.map((id) => first.get(id)!);
  });
  const points = $derived(rows.filter((r) => !!r.point));
  /** Those not as their device has them now. */
  const off = $derived(many.filter((p) => plantDiffersFromDevice(p, editor.project.devices?.find((d) => d.id === p.device))).map((p) => p.id));
  const POINT = new Set<PCol>(["point", "type", "signal", "terminals", "channel"]);
  const pointOf = (r: PRow) => plantById(editor.project, r.plant)?.points?.find((q) => q.name === r.point);

  const opt = (v: string, none = "None"): GridOption => ({ value: v, label: v || none });
  function shared(vs: string[]): { value: string; mixed?: true } {
    return vs.every((v) => v === vs[0]) ? { value: vs[0] ?? "" } : { value: "", mixed: true };
  }
  /** The choices every one of them has, in the first one's order. */
  const common = (rs: PRow[], c: PCol) => (SAME.has(c) ? rs.slice(0, 1) : rs).map((r) => optionsOf(editor.project, r, c)).reduce((a, b) => (a.length === b.length && a.every((x, i) => x === b[i]) ? a : a.filter((x) => b.includes(x))));
  /** Those a row's own say doesn't change. */
  const SAME = new Set<PCol>(["system", "mark", "power"]);

  const list = $derived.by((): GridRow[] => {
    if (!many.length) return [];
    const n = many.length;
    /** Each column's row or rows, set out after in the grid's own order, as one row's list is. */
    const by: Partial<Record<PCol, GridRow[]>> = {};
    const cell = (c: PCol, label: string, rs: PRow[], ed: GridRow["editor"], why: string, more: Partial<GridRow> = {}) => void (by[c] = [{ id: c, category: "", label, ...shared(rs.map((r) => actualOf(editor.project, r, c))), editor: ed, why, ...more }]);
    cell("system", "System", plants, { kind: "combo", options: (editor.project.systems ?? []).map((s) => opt(s)), placeholder: "None" }, "The system they're in: typed, a new one is made", { after: { label: "Systems…", to: "systems", title: "Every system: rename one, or put them in order" } });
    cell("description", "Description", plants, { kind: "text", placeholder: "None" }, `One description for the ${n}. Left alone, each keeps its own`);
    cell("mark", "Mark", plants, { kind: "combo", options: common(plants, "mark").filter(Boolean).map((v) => opt(v)), placeholder: "None" }, "Fan, Pump, Damper… or its own letters, printed on its edge");
    cell("power", "Power", plants, { kind: "select", options: common(plants, "power").map((v) => opt(v)) }, "By others prints POWER BY OTHERS on each view. From the panel: tick each one's power points under its own Power");
    const nets = editor.project.networks ?? [];
    /** Those whose device has the say of a line (ruled 30 Dec 2026, 12:37): it's read for them all. */
    const held = (c: PCol): Partial<GridRow> => {
      const them = points.filter((r) => { const p = plantById(editor.project, r.plant); const q = pointOf(r); return !!q && heldCol(heldByDevice(editor.project, p), c, q); });
      const devs = new Set(them.map((r) => plantById(editor.project, r.plant)!.device!));
      const one = devs.size === 1 ? editor.project.devices?.find((d) => d.id === [...devs][0]) : undefined;
      const on = [...new Set(them.map((r) => r.plant))];
      return them.length
        ? { lock: { says: `${them.length === points.length ? (points.length > 1 ? "Their" : "Its") : `${them.length} of them have their`} ${one ? `device's, ${one.name}` : "devices'"}.`, acts: [...(one ? [{ label: "Change it on the device", title: "In the Devices window: all its plant follow", run: () => editor.goToDevice(one.id) }] : []), { label: on.length === 1 ? "Drop the device here" : `Drop the device on these ${on.length}`, title: "They keep what they have, their own to change", run: () => dropDevice(editor, on, one?.name ?? "Their devices") }] } }
        : {};
    };
    if (points.length) {
      const types = shared(points.map((r) => actualOf(editor.project, r, "type")));
      cell("type", "IO type", points, { kind: "select", options: common(points, "type").map((v) => ({ ...opt(v), ...(v ? { tone: v.toLowerCase() } : {}) })) }, `What each is to the controller. ${points.length} point${points.length === 1 ? "" : "s"} picked`, held("type"));
      const alike = !types.mixed && !!types.value;
      const off = "They're different IO types: pick rows of one type, or set it here first";
      const like = (c: PCol, label: string, why: string) => (alike ? cell(c, label, points, { kind: "select", options: common(points, c).map((v) => opt(v)) }, why, held(c)) : void (by[c] = [{ id: c, category: "", label, value: "", mixed: true, shown: "(mixed)", editor: { kind: "read" }, off, why }]));
      const onComms = alike && types.value === "COMMS";
      if (!onComms) like("signal", "Signal", "How each is carried: volt-free, a voltage, a current, a resistance…");
      else {
        cell("signal", "Protocol", points, { kind: "combo", options: protocolsBy().map((v) => ({ ...opt(v, v), says: choiceSays(editor.project, "signal", v, { type: "COMMS" }), group: protocolGroup(v) })), placeholder: "None yet" }, "What they speak: picked, or typed", held("signal"));
        cell("network", "Network", points, { kind: "select", options: ["", ...nets.map((x) => x.name)].map((v) => opt(v)) }, nets.length ? "The LAN or bus they're on" : "No networks yet: + Network in Network makes one");
      }
      cell("terminals", "Terminals", points, { kind: "text", placeholder: "e.g. T1=Signal T2=Return" }, "Each one's terminals, written as the grid's cell has them: T1=Signal T2=Return", held("terminals"));
      const need = points.filter((r) => { const q = pointOf(r); return !!q && needsChannel(q); });
      const on = need.filter((r) => pointOf(r)!.channel).length;
      if (!onComms) by.channel = [{ id: "channels", category: "", label: "Channel", value: "", shown: need.length ? `${on} of ${need.length} allocated` : "None needed", editor: { kind: "read" }, why: "A channel each: Suggest gives these points alone the next free that take them, or fill down the column", ...(on < need.length ? { after: { label: "Suggest", to: "suggest", title: `The next free channels for the ${need.length - on} of these without one. The whole panel's is in Controller` } } : {}) }];
    }
    const drawn = many.filter((p) => allDrawn(editor.project, p)).length;
    by.drawn = [{ id: "drawn", category: "", label: "Drawn", value: "", shown: `${drawn} of ${n}`, editor: { kind: "read" }, why: "To draw, in Draft, places the rest" }];
    const nameless = many.filter((p) => !p.hideNumbers && (!p.terminals.length || terminalsWithoutId(p).length)).length;
    const own = many.filter((p) => p.hideOwn).length;
    return [
      { id: "device", category: "", label: "Device", ...shared(plants.map((r) => actualOf(editor.project, r, "device"))), editor: { kind: "select", options: common(plants, "device").map((v) => opt(v, "None yet")) }, why: "One device given to them all, its points, terminals and mark with it: only those that suit every one are listed", ...(off.length ? { check: { level: "warning" as const, why: `${off.length} of these ${off.length === 1 ? "isn't" : "aren't"} as ${off.length === 1 ? "its" : "their"} device has ${off.length === 1 ? "it" : "them"} now: Take the device's puts ${off.length === 1 ? "it" : "them"} right` }, after: { label: "Take the device's", to: "take", title: `${off.length} of them made what their device has` } } : { after: { label: "New…", to: "newDevice", title: `Made from ${plantLabel(many[0]!)} as it's set up, and given to them all` } }) },
      { id: "hideNumbers", category: "", label: "Hide terminal numbers", ...shared(many.map((p) => (p.hideNumbers ? "1" : "0"))), editor: { kind: "tick" }, why: `Each terminal shows its name alone, with no numbered box. A device sets it for every plant that's it; set here, it's these ones' own${own ? `, as ${own} ${own === 1 ? "has" : "have"} now` : ""}${nameless ? `. ${nameless} of these ${nameless === 1 ? "has" : "have"} a terminal with no name, and ${nameless === 1 ? "keeps its" : "keep their"} numbers` : ""}` },
      ...order.filter((c) => c !== "device" && !POINT.has(c)).flatMap((c) => by[c] ?? []),
      ...(points.length ? [{ id: "tabs", category: "", label: "", value: "", editor: { kind: "held" as const, wide: true } }] : []),
      ...order.filter((c) => POINT.has(c)).flatMap((c) => by[c] ?? []),
    ];
  });
  function onlink(to: string) {
    if (to === "newDevice") newDevice(editor, ids.map((id) => `plant:${id}`));
    else if (to === "systems") onsystems(many[0]?.system ?? "");
    else if (to === "suggest") suggestHere(editor, points);
    else if (to === "take") {
      const them = off;
      const took: TookTerminals[] = [];
      if (editor.apply((p) => them.forEach((id) => took.push(takeDeviceTerminals(p, id))))) editor.flash(tookAllText(took));
    }
  }
  function onchange(id: string, value: string) {
    editor.apply((p) => {
      if (id === "hideNumbers") return many.forEach((x) => { if (value !== "1" || (x.terminals.length && !terminalsWithoutId(x).length)) updatePlant(p, x.id, { hideNumbers: value === "1" }); });
      const rs = ["type", "signal", "terminals", "network"].includes(id) ? points : plants;
      for (const r of rs) setCell(p, { ...r }, id as PCol, value);
    });
  }
</script>

<PropGrid rows={list} plain {onchange} {onlink} {held} {pic} at={col} asked={moves} label="What they share" />
{#snippet held(r: GridRow)}{#if r.id === "tabs"}<div class="tabs">{points.length} point{points.length === 1 ? "" : "s"}</div>{/if}{/snippet}
{#snippet pic(r: GridRow, v: string)}{#if r.id === "mark"}<MarkPic says={v} />{/if}{/snippet}

<style>
  /* Over the points' lines, as one row's points' tabs are. */
  .tabs {
    margin: 0 -8px -6px -18px;
    padding: 5px 18px;
    border-bottom: 1px solid var(--line-strong);
    background: var(--raised);
    color: var(--text-2);
    font-weight: 600;
  }
</style>
