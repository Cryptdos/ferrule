<script lang="ts">
  /**
   * Network as one table (E792, ruled 30 Dec 2026, 18:32: "exist on one table … driving, like equipment and plant", and "we
   * make GRID on network a third view"): a row a network, a box on it, a device, a set or the controller, on the grid
   * Equipment and Parts are on, with the picked row's panel beside it. What a cell says, takes and does is the table's own
   * (`nettable.ts`); what's still to set, and how a row stands with the sheets, is said in its corners; a paste and an
   * import go in by the same rules (`netsheet.ts`). It redraws the concept, and the concept it.
   */
  import { tick, untrack } from "svelte";
  import { networkSideChecks } from "../../core/addresses";
  import { plantById } from "../../core/elementindex";
  import { choiceSays, protocolGroup } from "../../core/choicesays";
  import { deviceOfItem } from "../../core/equipment";
  import { protocolsFor } from "../../core/network";
  import { onNetworkOnly } from "../../core/design";
  import { suitsKind } from "../../core/devices";
  import {
    ALL_TYPES,
    NET_COLS,
    copyNetRows,
    drawnAt,
    dropNetRows,
    moveNetRows,
    netAgainst,
    netCell,
    netEditable,
    netFromEmpty,
    netOptions,
    netRows,
    newDevice,
    setNetCell,
    type NCol,
    type NRow,
  } from "../../core/nettable";
  import { needsReview, netReviewChoices, pasteNetwork, reviewNetwork, takeNetwork, type NetLine, type NetReviewRow } from "../../core/netsheet";
  import { setDevice } from "../../core/nettopo";
  import { setBlockAt, setGroups, setTagList, siteBlock } from "../../core/runs";
  import { nextTagFree } from "../../core/tagnext";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import { dotsLeft, findingsByPlant } from "../griddots";
  import { HiddenCols } from "../hiddencols.svelte";
  import { gridFootKeys } from "../keys";
  import { netDots, type NetDots, type NetFinding } from "../netdots";
  import { newDevice as newDeviceOf } from "../newdevice";
  import { landing, type PasteAt } from "../pastecells";
  import { startPlacing, startPlacingSets, startPlacingSite } from "../placing";
  import ColumnsMenu from "./ColumnsMenu.svelte";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import GridShell from "./GridShell.svelte";
  import NetProps from "./NetProps.svelte";
  import PasteReview from "./PasteReview.svelte";
  import type { RvRow } from "./ReviewTable.svelte";

  let {
    editor,
    pick,
    onpick,
    oninterfaces,
  }: {
    editor: Editor;
    /** The row the rest of Network has picked, as it's come to and as it changes. */
    pick: string;
    onpick: (r: NRow | undefined) => void;
    /** A box's ports, in their window. */
    oninterfaces: (id: string) => void;
  } = $props();

  const project = $derived(editor.project);
  const ALL = NET_COLS.map((c) => c.key);
  const hidden = new HiddenCols("ferrule.netSheet.hidden", ALL, "name", NET_COLS.filter((c) => c.rare).map((c) => c.key));
  let panel = $state(true);
  let gridOf: DataGrid | undefined = $state();

  const rows = $derived(netRows(project));
  const byId = $derived(new Map(rows.map((r) => [r.id, r])));
  const rowOf = (g: GRow) => byId.get(g.id);
  const plantOf = (id: string | undefined) => plantById(project, id);
  const netOf = (r: NRow) => project.networks?.find((n) => n.id === r.net);
  const setOf = (r: NRow) => netOf(r)?.sets?.find((s) => s.id === r.set);

  // What each row still needs, and what Check and the network side find on it.
  const against = $derived(netAgainst(project));
  const byPlant = $derived(findingsByPlant(editor.findings));
  const side = $derived(networkSideChecks(project, (it) => project.devices?.find((d) => d.id === it.device)?.comms).filter((f) => f.level !== "info"));
  function foundOn(r: NRow): NetFinding[] {
    const name = r.kind === "net" ? netOf(r)?.name : undefined;
    const mine = side.filter((f) => (r.plant ? f.plant.includes(r.plant) : !!name && !f.plant.length && f.message.includes(name)));
    return [...mine, ...(r.plant ? (byPlant.get(r.plant) ?? []).filter((f) => !mine.some((m) => m.message === f.message)) : [])];
  }
  const found = $derived(new Map(rows.map((r) => [r.id, foundOn(r)])));
  const dots = $derived(new Map<string, NetDots>(rows.map((r) => [r.id, netDots(project, r, against.get(r.id), found.get(r.id))])));

  /** Only what no column can say by itself, as Equipment's are. Several together narrow it. */
  const TESTS: { key: string; label: string; title: string; test: (r: NRow) => boolean }[] = [
    { key: "todo", label: "Not set up", title: "Rows with an amber or red corner, but for what's only still to draw", test: (r) => { const { drawn: _d, ...d } = dots.get(r.id) ?? {}; return dotsLeft(d) > 0; } },
    { key: "todraw", label: "To draw", title: "Not on a sheet yet", test: (r) => against.get(r.id)?.word === "to draw" },
    { key: "towire", label: "To wire", title: "On a sheet, and not wired to what it's plugged into", test: (r) => against.get(r.id)?.word === "to wire" },
    { key: "wrong", label: "Wired another way", title: "Wired on a sheet another way than it's shown here", test: (r) => against.get(r.id)?.level === "wrong" },
    { key: "check", label: "Check", title: "A warning or an error on it", test: (r) => !!found.get(r.id)?.length },
  ];
  let quick: string[] = $state([]);
  let picked: NRow[] = $state([]);
  const passes = (r: NRow) => TESTS.every((t) => !quick.includes(t.key) || t.test(r));
  const chips = $derived(TESTS.map((t) => ({ key: t.key, label: t.label, title: `${t.title}. Several together narrow it`, n: rows.filter(t.test).length })).filter((t) => t.key === "todo" || t.key === "check" || t.n > 0 || quick.includes(t.key)));
  /** The rows you're on that fitted when you came to them stay as you set them, till you leave. */
  let stay: Set<string> = $state(new Set());
  const onKey = $derived(picked.map((r) => r.id).join("|"));
  $effect(() => {
    void quick;
    void onKey;
    untrack(() => (stay = quick.length ? new Set(picked.filter(passes).map((r) => r.id)) : new Set()));
  });
  const shown = $derived(rows.filter((r) => passes(r) || stay.has(r.id)));
  function clearAll() {
    quick = [];
    gridOf?.clearFilters();
  }

  /** What a cell that isn't changed here says as it's tried, and the way to where it is. */
  function lockOf(r: NRow, c: NCol, says: string): NonNullable<GCell["lock"]> {
    const it = plantOf(r.plant);
    const dev = r.kind === "set" ? setDevice(project, setOf(r)!) : it ? deviceOfItem(project, it) : undefined;
    const at = drawnAt(project, r);
    const acts: NonNullable<GCell["lock"]>["acts"] = [];
    if (/wiring/.test(says) && at) acts.push({ label: "Go to it on the drawing", run: () => editor.goTo(at.el) });
    if (r.kind === "ctrl" && /Controller/.test(says)) acts.push({ label: "Go to Controller", run: () => (editor.designView = "controller") });
    if ((c === "ifs" || c === "ul" || c === "up") && dev && r.kind !== "net") acts.push({ label: "Change it on the device", title: "In the Devices window", run: () => editor.goToDevice(dev.id) });
    return { says: `${says}.`, acts };
  }
  /** Whether a row's thing can be put on a sheet from here: not there yet, and drawn on one. */
  function canPlace(r: NRow): boolean {
    if (r.kind === "net") return !!netOf(r)?.sitsOn && !siteBlock(project, r.net);
    if (r.kind === "set") return !setBlockAt(project, r.net, r.set!);
    const it = plantOf(r.plant);
    return !!it && r.kind !== "ctrl" && !!it.terminals.length && !onNetworkOnly(it) && !drawnAt(project, r) || (!!it && r.kind === "equip" && !!it.terminals.length && !drawnAt(project, r));
  }
  function place(r: NRow) {
    if (r.kind === "net") return void startPlacingSite(editor, r.net);
    if (r.kind === "set") {
      const g = setGroups(project, netOf(r)!).find((x) => x.sets.some((s) => s.id === r.set));
      return void (g && startPlacingSets(editor, g.id));
    }
    const it = plantOf(r.plant);
    if (it) startPlacing(editor, it);
  }
  const GHOST: Partial<Record<NCol, string>> & Record<string, string> = { network: "<network>", type: "<type>", name: "<name>", tag: "<tag>", count: "<how many>", device: "<device>", plug: "<plugged into>", protocol: "<protocol>" };
  /** A row nothing's set on yet: its cells say what they're for. */
  const isBlank = (r: NRow) => { const it = r.kind === "dev" ? plantOf(r.plant) : undefined; return !!it && !it.tag && !it.description?.trim() && !it.device; };
  function gridRow(r: NRow, n: number): GRow {
    const cells: Record<string, GCell> = {};
    const need = dots.get(r.id) ?? {};
    const blank = isBlank(r);
    for (const { key: c, read } of NET_COLS) {
      const x = netCell(project, r, c);
      const d = x.wrong ? undefined : need[c];
      const at = c === "drawn" ? drawnAt(project, r) : undefined;
      cells[c] = {
        text: x.text,
        ...(x.strong ? { strong: true } : {}),
        ...(x.grey || (r.kind === "ctrl" && x.held !== undefined) ? { grey: true } : {}),
        ...(x.tick !== undefined ? { tick: x.tick } : {}),
        ...(x.title ? { title: x.title } : {}),
        ...(x.dead !== undefined && !(c === "drawn" && !x.text && canPlace(r)) ? { dead: true, title: x.dead } : {}),
        ...(x.held !== undefined && !(read && c === "drawn") ? { lock: lockOf(r, c, x.held) } : {}),
        ...(x.wrong ? { wrong: x.wrong } : {}),
        ...(d ? { dot: d } : {}),
        ...(c === "name" && r.depth ? { depth: r.depth } : {}),
        ...(at ? { go: "Go to it on the drawing" } : {}),
        ...(c === "drawn" && !x.text && canPlace(r) ? { act: { text: "Place", title: "Put it on a sheet: Draft, with it on the pointer" } } : {}),
        ...(c === "device" && x.text && deviceIdOf(r) ? { go: `Go to ${x.text}, in the Devices window` } : {}),
        ...(blank && !x.text && x.dead === undefined && GHOST[c] ? { ghost: GHOST[c] } : {}),
      };
    }
    return { id: r.id, n, cells, ...(r.kind === "net" ? { band: true } : {}) };
  }
  const deviceIdOf = (r: NRow): string | undefined => {
    if (r.kind === "set") return setDevice(project, setOf(r)!)?.id;
    const it = plantOf(r.plant);
    return it && deviceOfItem(project, it)?.id;
  };
  const groups: GGroup[] = $derived([{ key: "", rows: shown.map((r, i) => gridRow(r, i + 1)), empty: { hint: "", cols: GHOST, ghost: GHOST } }]);
  const cols = $derived(NET_COLS.filter((c) => !hidden.keys.includes(c.key)));
  const columnsNow = (): NCol[] => (gridOf?.columns() ?? cols.map((c) => c.key)) as NCol[];
  /** Every column, one out of sight after the one it usually follows: the panel's lines. */
  const inOrder = $derived.by((): NCol[] => {
    const out = [...((gridOf?.columns() ?? []) as NCol[])];
    ALL.forEach((c, i) => {
      if (!out.includes(c)) out.splice(i ? out.indexOf(ALL[i - 1]!) + 1 : 0, 0, c);
    });
    return out;
  });

  // The row picked is what the rest of Network has picked, and the other way about.
  let told = "";
  let col: NCol = $state("name");
  let moves = $state(0);
  let atTold = "";
  function onpickGrid(p: GPick) {
    picked = p.rows.map((x) => rowOf(x.row)).filter((r): r is NRow => !!r);
    const id = picked.length === 1 ? picked[0]!.id : "";
    if (picked.length && id !== told) {
      told = id;
      onpick(picked.length === 1 ? picked[0] : undefined);
    }
    const c = p.cols[0] as NCol;
    const now = `${id}|${c}`;
    if (p.cols.length === 1 && now !== atTold) ((col = c), moves++);
    atTold = p.cols.length === 1 ? now : "";
  }
  $effect(() => {
    const id = pick;
    untrack(() => {
      if (!id || id === told) return;
      told = id;
      // A quick filter hiding it goes (v0.9 E336): what's asked for is always shown.
      if (quick.length && !shown.some((r) => r.id === id) && rows.some((r) => r.id === id)) {
        quick = [];
        editor.flash("Filter cleared to show it");
      }
      void tick().then(() => gridOf?.pickRow(id, true));
    });
  });

  const useLib = $derived(project.useDeviceLibrary !== false);
  $effect(() => {
    if (useLib) void deviceLibrary.load();
  });
  const library = $derived(useLib && deviceLibrary.loaded ? deviceLibrary.list : []);

  function choices(g: GRow, c: string): GChoices | undefined {
    const r = rowOf(g);
    if (!r) return undefined;
    const col = c as NCol;
    const list = netOptions(project, r, col).map((t) => ({ text: t, says: t ? saysOf(r, col, t) : col === "plug" && netOf(r)?.sitsOn && r.kind === "net" ? "nothing printed" : "none", ...(col === "protocol" && t ? { group: protocolGroup(t) } : {}) }));
    const dev = deviceIdOf(r);
    const extra: GChoices["extra"] =
      col === "device" && r.kind !== "ctrl"
        ? { ...(dev ? { also: { text: `Go to ${project.devices!.find((d) => d.id === dev)!.name}`, says: "In the Devices window", run: () => editor.goToDevice(dev) } } : {}), text: r.kind === "set" ? "Open Devices…" : "New device…", says: r.kind === "set" ? "to make or find it" : "from this one", run: () => (r.kind === "set" ? editor.openDevices([]) : void newDeviceOf(editor, [`plant:${r.plant}`])) }
        : col === "ifs" && r.kind === "equip"
          ? { text: "Each one…", says: "named, a row each", run: () => oninterfaces(r.plant!) }
          : undefined;
    // A network's name makes one that isn't there; a protocol, ports and a set's device are typed too.
    const typed = col === "network" || col === "protocol" || col === "ifs" || (col === "device" && r.kind === "set") || (col === "plug" && r.kind === "net" && !!netOf(r)?.sitsOn);
    return list.length || extra ? { ...(typed ? {} : { strict: true }), list, ...(extra ? { extra } : {}) } : undefined;
  }
  function saysOf(r: NRow, c: NCol, t: string): string {
    if (c === "network" || c === "device") return choiceSays(project, c, t) ?? "";
    if (c === "plug") {
      const box = rows.find((x) => (x.kind === "equip" || x.kind === "ctrl") && netCell(project, x, "name").text === t);
      return box ? netCell(project, box, "used").text : t === netOf(r)?.name ? "straight in" : "";
    }
    return "";
  }
  function emptyChoices(c: string): GChoices | undefined {
    if (c === "type") return { strict: true, list: ALL_TYPES.filter((t) => t !== "Set").map((text) => ({ text })) };
    if (c === "network") return project.networks?.length ? { list: project.networks.map((n) => ({ text: n.name, says: choiceSays(project, "network", n.name) ?? "" })) } : undefined;
    if (c === "protocol") return { list: [...new Set([...protocolsFor("bus"), ...protocolsFor("lan")])].map((text) => ({ text, group: protocolGroup(text) })) };
    if (c === "device") {
      const list = (project.devices ?? []).filter((d) => suitsKind(d, "netEquipment") || (suitsKind(d, "plant") && d.comms));
      return list.length ? { strict: true, list: list.map((d) => ({ text: d.name, says: choiceSays(project, "device", d.name) ?? "" })) } : undefined;
    }
    return undefined;
  }

  /** An edit, and what it moved said. The row it's on after. */
  function edit(f: (p: typeof editor.project) => { said?: string; row?: string }): string | undefined {
    let done: { said?: string; row?: string } = {};
    if (!editor.apply((p) => void (done = f(p)))) return undefined;
    if (done.said) editor.flash(done.said);
    return done.row;
  }
  function oncommit(g: GRow, c: string, value: string): string | void {
    const r = rowOf(g);
    if (!r || value === g.cells[c]?.text) return;
    return edit((p) => setNetCell(p, r, c as NCol, value, undefined, library)) ?? r.id;
  }
  /** Several cells set at once: those that take it, the rest said. */
  function setAll(sets: { row: GRow; col: string; value: string }[], also?: (p: typeof editor.project) => string): boolean {
    let [n, why, said] = [0, "", ""];
    const ok = editor.apply((p) => {
      for (const x of sets) {
        const r = rowOf(x.row);
        if (!r || !netEditable(p, r, x.col as NCol)) continue;
        try {
          setNetCell(p, r, x.col as NCol, x.value, undefined, library);
          n++;
        } catch (e) {
          why ||= (e as Error).message;
        }
      }
      said = also?.(p) ?? "";
    });
    const left = sets.length - n;
    if (ok && (left || said)) editor.flash([n ? `${n} cell${n === 1 ? "" : "s"} set` : "", said, left ? `${left} left as ${left === 1 ? "it was" : "they were"}${why ? `: ${why}` : ""}` : ""].filter(Boolean).join(". "));
    return ok;
  }
  function onempty(_g: GGroup, c: string, value: string): string | void {
    let made: string | undefined;
    if (editor.apply((p) => void (made = netFromEmpty(p, "", c as NCol, value)))) return made;
  }
  /** The (+): an empty row at the foot, its network ready to type. */
  function onadd() {
    let id = "";
    if (editor.apply((p) => void (id = newDevice(p, "")))) void tick().then(() => gridOf?.editAt(id, columnsNow()[0]!));
  }
  function oninsert(g: GRow, below: boolean, n: number) {
    const r = rowOf(g);
    if (!r) return;
    const made: string[] = [];
    if (
      !editor.apply((p) => {
        for (let k = 0; k < n; k++) made.push(newDevice(p, r.net));
        const now = netRows(p);
        const its = now.filter((x) => made.includes(x.id));
        const i = now.findIndex((x) => x.id === r.id);
        const next = below || r.kind === "net" || r.kind === "ctrl" ? now.slice(i + 1).find((x) => x.net === r.net && !made.includes(x.id) && x.kind !== "ctrl") : r;
        // Where Draft has its order, they're put where it has them.
        try {
          if (r.net) moveNetRows(p, its, next ?? null);
        } catch {
          /* its order is Draft's */
        }
      })
    )
      return;
    void tick().then(() => gridOf?.editAt(made[0]!, "name"));
  }
  function ondeleterows(gs: GRow[]) {
    const rs = gs.map(rowOf).filter((r): r is NRow => !!r);
    let done = { gone: 0, off: 0, kept: 0 };
    if (!editor.apply((p) => void (done = dropNetRows(p, rs)))) return;
    onpick(undefined);
    editor.flash([done.gone ? `${done.gone} deleted` : "", done.off ? `${done.off} taken off ${done.off === 1 ? "its network: it's" : "their networks: they're"} in Equipment still` : "", done.kept ? "the controller stays: it's on Controller" : ""].filter(Boolean).join(", ") + (done.gone + done.off ? `. Undo brings ${done.gone + done.off === 1 ? "it" : "them"} back` : ""));
  }
  function onmoverows(gs: GRow[], before: GRow | null) {
    const rs = gs.map(rowOf).filter((r): r is NRow => !!r);
    if (rs.length) editor.apply((p) => moveNetRows(p, rs, before ? (rowOf(before) ?? null) : null));
  }
  /** Alt and an arrow: the rows picked up or down past the next one of theirs. */
  function onmove(gs: GRow[], dir: -1 | 1) {
    const rs = gs.map(rowOf).filter((r): r is NRow => !!r);
    const first = rs[0];
    if (!first) return;
    const mine = rows.filter((r) => (first.kind === "net" ? r.kind === "net" : r.net === first.net && r.kind !== "net" && r.kind !== "ctrl" && r.depth === first.depth));
    const ids = new Set(rs.map((r) => r.id));
    const at = mine.findIndex((r) => ids.has(r.id));
    const end = mine.reduce((n, r, i) => (ids.has(r.id) ? i : n), -1);
    if (dir < 0 ? at <= 0 : end >= mine.length - 1) return;
    editor.apply((p) => moveNetRows(p, rs, dir < 0 ? mine[at - 1]! : (mine[end + 2] ?? null)));
  }
  /** What a fill puts in next: a tag's number counted on past those taken; else the grid's own rule. */
  function series(_from: GRow[], c: string, texts: string[], n: number): string[] | undefined {
    if (c !== "tag") return undefined;
    const used = new Set([...project.plant.map((p) => p.tag).filter(Boolean), ...(project.networks ?? []).flatMap((x) => (x.sets ?? []).flatMap(setTagList))]);
    let t = texts[texts.length - 1]!;
    if (!/^[^,;[]*\d$/.test(t) || / to /.test(t)) return Array.from({ length: n }, () => t);
    return Array.from({ length: n }, () => {
      t = nextTagFree(used, t) ?? "";
      used.add(t);
      return t;
    });
  }
  let paste: NetLine[] | null = $state(null);
  /** The paste as it'd leave the project: what a cell of its review can be set to is read from it. */
  let pasted: ReturnType<typeof reviewNetwork> | undefined;
  function onpaste(_text: string, at: PasteAt) {
    const { read } = at;
    const list = read.lines.filter((l) => l.some((x) => x.trim()));
    if (!list.length) return;
    // Whole rows copied from here are more of them.
    if (at.whole && !at.cut) {
      const rs = at.whole.map(rowOf).filter((r): r is NRow => !!r && r.kind !== "net" && r.kind !== "ctrl");
      const times = rs.length === 1 ? Math.max(1, at.picked?.rows.length ?? 1) : 1;
      let made: string[] = [];
      if (rs.length && editor.apply((p) => { for (let k = 0; k < times; k++) made.push(...copyNetRows(p, rs)); })) {
        editor.flash(`${made.length} added, ${made.length === 1 ? "its tag" : "each tag"} the next one free`);
        void tick().then(() => gridOf?.pickRows(made));
      }
      return;
    }
    // Whole rows, or a table with its names, are things of the network; anything else pasted on a row is its cells.
    if (!read.rows && !(read.named && read.keys.includes("name")) && at.row) {
      const { sets, same, past, keys } = landing<NCol>(at);
      if (same && !sets.length && !past.length) return;
      setAll([...(at.cut ?? []), ...sets], past.length ? (p) => { const r = pasteNetwork(p, past.map((l) => Object.fromEntries(keys.map((k, i) => [k, (l[i] ?? "").trim()]))), library); return `${r.ids.length} added${r.said ? `. ${r.said}` : ""}`; } : undefined);
      return;
    }
    const cells = list.map((l) => Object.fromEntries(read.keys.map((k, i) => [k, (l[i] ?? "").trim()])) as NetLine["cells"]);
    // Things that are here already, or that can't go in as they are: shown first.
    const raw = cells.map((c, i): NetLine => ({ line: i + 1, cells: c }));
    if (needsReview(project, raw, library)) return void (paste = raw);
    let r = { ids: [] as string[], said: "" };
    if (!editor.apply((p) => void (r = pasteNetwork(p, cells, library)))) return;
    editor.flash(`${r.ids.length} row${r.ids.length === 1 ? "" : "s"} put in${r.said ? `. ${r.said}` : ""}`);
    void tick().then(() => gridOf?.pickRows(r.ids));
  }
  function ongo(g: GRow, c: string) {
    const r = rowOf(g);
    if (!r) return;
    if (c === "device") { const id = deviceIdOf(r); return void (id && editor.goToDevice(id)); }
    const at = drawnAt(project, r);
    if (at) editor.goTo(at.el);
  }
  function menuItems(p: GPick) {
    const rs = p.rows.map((x) => rowOf(x.row)).filter((r): r is NRow => !!r);
    const one = rs.length === 1 ? rs[0] : undefined;
    const at = one && drawnAt(project, one);
    const off = rs.filter((r) => (r.kind === "equip" || r.kind === "dev") && r.net && netEditable(project, r, "network"));
    const net = one && netOf(one);
    const on = (label: string, type: string) => ({ label, run: () => { let id = ""; if (editor.apply((p) => void (id = netFromEmpty(p, one!.net, "type", type)))) void tick().then(() => gridOf?.editAt(id, "name")); } });
    return [
      ...(one && one.kind !== "net" || net?.sitsOn ? [{ label: "Go to it on the drawing", run: () => at && editor.goTo(at.el), off: !at, title: !one ? "Several are picked: pick one to go to it" : at ? `At ${at.said}` : "Not drawn yet" }] : []),
      ...(one && canPlace(one) ? [{ label: "Place it on a sheet", title: "Draft, with it on the pointer", run: () => place(one) }] : []),
      ...(one?.kind === "equip" ? [{ label: "Its ports…", title: "A row each: named, one marked its link up, one that powers it", run: () => oninterfaces(one.plant!) }] : []),
      ...(net ? [on(`New device on ${net.name}`, "Device"), on(`New set on ${net.name}`, "Set"), ...(net.kind === "lan" ? [on(`New switch on ${net.name}`, "Switch"), on(`New converter on ${net.name}`, "Converter"), on(`New patch point on ${net.name}`, "Patch point")] : [])] : []),
      ...(off.length ? [{ label: off.length === 1 ? "Take it off its network" : `Take the ${off.length} off their networks`, run: () => editor.apply((p) => off.forEach((r) => setNetCell(p, r, "network", ""))) }] : []),
      ...(p.cols.length === cols.length ? [] : [{ label: `Delete ${rs.length === 1 ? "its row" : `${rs.length} rows`}`, title: "A network goes, its things left on none; what's in Equipment too is only taken off its network. One undo", run: () => gridOf?.dropRows(rs.map((r) => r.id)) }]),
    ];
  }
  const devices = $derived(rows.reduce((n, r) => n + (r.kind === "dev" ? 1 : r.kind === "set" ? (setOf(r)?.count ?? 0) : 0), 0));
  const count = $derived(`${project.networks?.length ?? 0} network${project.networks?.length === 1 ? "" : "s"}, ${devices} device${devices === 1 ? "" : "s"}`);
  /** Duplicate ×n on the devices picked (v0.9 E421, kept by E792): a set counts its own, and a box or a network isn't copied. */
  function onduplicate(rows: GRow[]) {
    const ids = [...new Set(rows.map(rowOf).filter((r) => r?.kind === "dev" && !!r.plant).map((r) => r!.plant!))];
    if (!ids.length) return editor.flash("Duplicate ×n copies devices: pick a device's row. A set has How many", undefined, { tone: "warning" });
    editor.duplicateOf = ids;
    editor.open.designDuplicate = true;
  }
</script>

<GridShell store="network" tests={chips} bind:quick bind:panel onclear={clearAll}>
  {#snippet tools()}
    <ColumnsMenu cols={NET_COLS} hidden={hidden.keys} always="name" shown={gridOf?.columns() ?? []} frozen={gridOf?.frozenTo() ?? ""} onhide={hidden.set} onfreeze={(k) => gridOf?.freezeTo(k)} />
  {/snippet}
  {#snippet grid()}
    <DataGrid
      bind:this={gridOf}
      {groups}
      {cols}
      label="Network as a grid"
      store="network"
      freeze="name"
      editable={(g, c) => { const r = rowOf(g); return !!r && netEditable(project, r, c as NCol); }}
      {choices}
      {oncommit}
      {onempty}
      onuse={(g, c, meant) => void oncommit(g, c, meant)}
      onpick={onpickGrid}
      {ondeleterows}
      {onpaste}
      every={NET_COLS}
      {series}
      ondetails={() => (panel = !panel)}
      onact={(g) => { const r = rowOf(g); if (r) place(r); }}
      {onadd}
      {emptyChoices}
      onhide={(c) => hidden.set(c, true)}
      {oninsert}
      {onmove}
      {onmoverows}
      {ongo}
      {onduplicate}
      replaceable={(g, c) => { const r = rowOf(g); return !!r && netEditable(project, r, c as NCol); }}
      oncommitmany={(gs, c, value) => void setAll(gs.map((row) => ({ row, col: c, value })))}
      onsetmany={(sets) => void setAll(sets)}
      footKeys={gridFootKeys({ ticks: true, duplicate: true })}
      outOf={rows.length}
      {count}
      flash={(said) => editor.flash(said)}
      undo={() => editor.undo()}
      redo={() => editor.redo()}
      {menuItems}
    />
  {/snippet}
  {#snippet side()}
    <NetProps {editor} rows={picked} order={inOrder} {col} {moves} dots={picked.length === 1 ? dots.get(picked[0]!.id) : undefined} {oninterfaces} onrow={(id) => void tick().then(() => gridOf?.pickRow(id, true))} onat={(c) => picked.length === 1 && gridOf?.pickCell(picked[0]!.id, c)} />
  {/snippet}
</GridShell>
{#if paste}
  {@const raw = paste}
  <PasteReview
    {editor}
    n={raw.length}
    where="Network"
    hint="Some of these are here already, or can't go in as they are, so they're shown first."
    store="review.network"
    cols={NET_COLS}
    review={(p, edits) => { const r = reviewNetwork(p, raw, { edits, library }); pasted = r; return r.rows as RvRow[]; }}
    choices={(r, c) => netReviewChoices(pasted, r.id, c)}
    take={(p, rs, edits, taken) => takeNetwork(p, rs as unknown as NetReviewRow[], raw, edits, (r) => taken(r as unknown as RvRow), library)}
    onclose={() => (paste = null)}
  />
{/if}
