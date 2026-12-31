<script lang="ts">
  /**
   * Terminals as a grid, a row each (30 Dec 2026, 12:13): a device's (E719), a plant's, or with `point` one of its points'
   * alone. Number, name, the point it's on and what it does there; how it's shown and its group where the list has them.
   * One piece of code for all three, so a terminal's set one way wherever it's met. Its owner applies each change (`run`).
   */
  import { tick } from "svelte";
  import { STAND, TERM_COLS, byPoint, deleteTerms, moveTerms, newTerm, offPoint, pointTerm, setPointRole, setTerm, termOptions, termText, theirs, type TermCol } from "../../core/devicestand";
  import { channelKind } from "../../core/design";
  import { FORM_GROUPS, POINT_FORMS, type IoPoint, type PlantItem, type Project } from "../../core/model";
  import { termSetsOf } from "../../core/plantgrid";
  import { ROLE_WORDS, commonNamed, commonsOffered, formLabel } from "../../core/points";
  import { OpError, heldByDevice, updatePoint } from "../../core/ops";
  import { idsOffered } from "../../core/termids";
  import { rolesFor } from "../../core/modules";
  import { pointVoltage } from "../../core/voltage";
  import type { Editor } from "../editor.svelte";
  import { heldSays } from "../heldsays";
  import { landing, linesOf, type PasteAt } from "../pastecells";
  import DataGrid, { type GCell, type GChoices, type GGroup, type GRow } from "./DataGrid.svelte";

  let {
    editor,
    project,
    item,
    run,
    point,
    store,
    tall = false,
    undoes = true,
  }: {
    editor: Editor;
    /** The project the item's in: the editor's, or a device's stand-in. */
    project: Project;
    item: PlantItem;
    run: (fn: (p: Project) => void) => boolean;
    /** Its terminals alone, and a new one put on it. */
    point?: string;
    store: string;
    /** As tall as what holds it: a window's, not a few rows in another list. */
    tall?: boolean;
    /** Its changes are the project's, to undo; a library device's aren't. */
    undoes?: boolean;
  } = $props();

  const id = $derived(item.id);
  /** Its device's to change (ruled 30 Dec 2026, 12:37): read here, a cell tried saying so. */
  const held = $derived(id === STAND ? undefined : heldByDevice(project, item));
  const lock = $derived(held ? heldSays(editor, item, held.dev) : undefined);
  const points = $derived(item.points ?? []);
  const of = $derived(point === undefined ? undefined : points.find((q) => q.name === point));
  /** A point's in its own order, as its line writes them; a plant's in the order it's drawn in. */
  const keys = $derived(of ? of.pins : item.terminals);
  const any = (k: "group" | "shownAs") => item.terminals.some((t) => item.pins?.[t]?.[k]);
  /** A comms point's terminals have nothing more to say than how they're shown: a terminal, or a port. */
  const bus = $derived(of?.form === "comms");
  /** A module's points each have a form of their own (v0.9 E294): a channel's, its power's, a port's. */
  const mod = $derived(!!item.module);
  const formOf = (q: IoPoint) => { const k = mod ? channelKind(item, q) : undefined; return k === "UIO" ? "Universal IO" : k === "UI" ? "Universal input" : q.form === "none" ? "" : formLabel(q.form); };
  /** A module's group is said only where it isn't its point's name, as the drawing reads it (E611). */
  const apart = $derived(item.terminals.some((t) => { const g = item.pins?.[t]?.group; return !!g && !points.some((q) => q.name === g && q.pins.includes(t)); }));
  type Col = TermCol | "form";
  const cols: { key: Col; label: string; w: number }[] = $derived(TERM_COLS.flatMap((c): { key: Col; label: string; w: number }[] => (c.key === "shown" && mod ? [{ key: "form", label: "Form", w: 150 }, c] : [c])).filter((c) => (c.key === "form" ? true : c.key === "group" ? (mod ? apart : any("group")) : c.key === "shown" ? !of || bus || any("shownAs") : c.key === "point" ? !of : c.key === "role" ? !bus : true)));
  /** What a terminal is on this point, or on each it's on. */
  const does = (t: string) => {
    if (of) return of.roles?.[t] ? ROLE_WORDS[of.roles[t]!] : "";
    // A module's common on several channels says once what it does on them all.
    const text = termText(item, t, "role");
    return mod ? [...new Set(text.split(", "))].join(", ").replace(/^–$/, "") : text;
  };
  /** A module's port on the point that's it (E751): what it's on, and its form, are what it is. */
  const socket = (t: string) => mod && !!item.pins?.[t]?.shownAs && points.some((q) => q.form === "comms" && q.pins.length === 1 && q.pins[0] === t);
  const bare = (q: IoPoint, t: string) => q.form !== "none" && q.form !== "comms" && !q.roles?.[t];
  const rows: GGroup[] = $derived([
    {
      key: "",
      rows: keys.map((t, i): GRow => {
        const cells: Record<string, GCell> = {};
        const on = of ? [of] : points.filter((q) => q.pins.includes(t));
        const also = of ? points.filter((q) => q !== of && q.pins.includes(t)).map((q) => q.name) : [];
        for (const c of cols) {
          const text = c.key === "role" ? does(t) : c.key === "form" ? [...new Set(on.map(formOf))].join(", ") : termText(item, t, c.key);
          // A universal channel is what its module is: any of its types, whichever point it's given.
          const any_ = c.key === "form" && on.some((q) => /^U/.test(channelKind(item, q) ?? ""));
          cells[c.key] = {
            text,
            ...(c.key === "name" ? { strong: true, ...(also.length ? { title: `On ${also.join(" and ")} too: shared` } : {}) } : {}),
            ...(c.key === "shown" && text === "Terminal" ? { grey: true } : {}),
            ...(c.key === "point" && socket(t) ? { grey: true, title: "A port is a point of its own: a network leaves it" } : {}),
            ...(c.key === "point" && !text ? { ghost: item.pins?.[t]?.shownAs ? "a port" : "on none" } : {}),
            ...(c.key === "form" ? (socket(t) ? { grey: true, title: "A port is a point of its own: a network leaves it" } : any_ ? { grey: true, title: "Its module's type: it takes any of these" } : !on.length ? { dead: true, title: "It's on no point" } : on.some((q) => q.pins[0] !== t) ? { grey: true } : {}) : {}),
            ...(c.key === "form" && !text && on.length ? { ghost: "<form>", dot: { level: "todo" as const, title: "What its point is" } } : {}),
            ...(mod && c.key === "role" && !text && on.length ? { ghost: "–" } : {}),
            ...(!mod && c.key === "role" && on.some((q) => bare(q, t)) ? { ghost: "<does>", dot: { level: "todo" as const, title: "What it does on its point" } } : {}),
            ...(c.key === "role" && !on.length ? { dead: true, title: "It's on no point, so there's nothing it does" } : {}),
            ...(c.key === "role" && on.length && on.every((q) => q.form === "comms") ? { dead: true, title: "A bus's terminals have nothing more to say" } : {}),
            ...(c.key === "n" && !text ? { ghost: "–", title: "A port has no number" } : {}),
            ...(lock ? { lock } : {}),
          };
        }
        return { id: t, n: i + 1, cells };
      }),
      ...(lock ? {} : { empty: { hint: "", cols: Object.fromEntries(cols.filter((c) => c.key !== "n").map((c) => [c.key, ""])), ghost: { name: "<name>", point: "<point>", role: "<does>" } } }),
    },
  ]);

  const BUS: Record<string, string> = { "A-": "the pair's inverting wire", "B+": "the pair's other", "0V": "its reference", SCN: "the cable's screen", ETH: "an Ethernet port", ETH1: "an Ethernet port", ETH2: "an Ethernet port" };
  /** The names its place asks for: those usual for what it does, else for anything its point can have, then the plant's others. */
  function names(t?: string): GChoices | undefined {
    const q = of ?? (t ? points.find((x) => x.pins.includes(t)) : points.length === 1 ? points[0] : undefined);
    const list: GChoices["list"] = [];
    const seen = new Set<string>();
    if (q?.form === "comms") return { list: [...new Set(termSetsOf(project, item, q).flatMap((x) => x.text.split(" ")))].map((text) => ({ text, says: BUS[text] })) };
    if (q) {
      const v = pointVoltage(project, item, q)?.text ?? q.signal;
      const mine = t ? q.roles?.[t] : undefined;
      for (const r of mine ? [mine] : rolesFor(project, item, q).map((x) => x.role)) for (const n of idsOffered(r, q.form, v)) if (!seen.has(n) && seen.add(n)) list.push({ text: n, says: ROLE_WORDS[r] });
    }
    // The plant's own that can be on it too: its commons, shared with the point that has them, and any on no point yet.
    if (of && !t) {
      const name = (k: string) => item.pins?.[k]?.id?.trim() || k;
      const more: GChoices["list"] = [...commonsOffered(project, item, of)].filter(([k]) => !of.pins.includes(k)).map(([k, at]) => ({ text: commonNamed(project, item, of, name(k)) === k ? name(k) : theirs(name(k), at.point), says: `${at.point}'s ${ROLE_WORDS[at.role]}, shared` }));
      for (const k of item.terminals) if (!points.some((x) => x.pins.includes(k))) more.push({ text: name(k), says: "the plant's, on no point yet" });
      list.unshift(...more.filter((x) => !seen.has(x.text) || list.splice(list.findIndex((y) => y.text === x.text), 1)));
    }
    return list.length ? { list } : undefined;
  }
  function choices(row: GRow, c: string): GChoices | undefined {
    if (c === "name") return names(row.id);
    if (c === "role" && of) return { strict: true, list: ["", ...rolesFor(project, item, of).map((x) => ROLE_WORDS[x.role])].map((text) => ({ text, says: text ? rolesFor(project, item, of).find((x) => ROLE_WORDS[x.role] === text)?.does : "none" })) };
    if (c === "form") return { strict: true, list: FORM_GROUPS.flatMap((g) => POINT_FORMS.filter((f) => f.group === g.value).map((f) => ({ text: f.label, says: f.hint, group: g.label }))) };
    const list = termOptions(item, row.id, c as TermCol);
    return list.length ? { ...(c === "shown" || c === "role" ? { strict: true } : {}), list: list.map((text) => ({ text, ...(text === "" ? { says: c === "point" ? "on none" : "none" } : {}) })) } : undefined;
  }
  const editable = (row: GRow, c: string) => !lock && !row.cells[c]?.dead && !(socket(row.id) && (c === "point" || c === "form")) && !(c === "form" && /^Universal/.test(row.cells.form?.text ?? "")) && !(c === "n" && !!item.pins?.[row.id]?.shownAs);
  /** A cell set; a name picked for what it does says so too, where nothing's said yet. */
  function put(p: Project, key: string, c: Col, v: string): string {
    if (c === "form") {
      const f = POINT_FORMS.find((x) => x.label.toLowerCase() === v.trim().toLowerCase())?.value;
      if (v.trim() && !f) throw new OpError(`${v.trim()} isn't a form: pick one from its list`);
      if (f) for (const q of p.plant.find((x) => x.id === id)?.points ?? []) if (q.pins.includes(key)) updatePoint(p, id, q.name, { form: f, formByHand: true });
      return key;
    }
    if (c === "role" && point !== undefined) return setPointRole(p, id, point, key, v), key;
    const now = setTerm(p, key, c, v, id);
    if (c === "name" && v.trim()) {
      const it = p.plant.find((x) => x.id === id)!;
      const q = point !== undefined ? it.points?.find((x) => x.name === point) : it.points?.filter((x) => x.pins.includes(now)).length === 1 ? it.points.find((x) => x.pins.includes(now)) : undefined;
      const says = q && !q.roles?.[now] ? names()?.list.filter((x) => x.text.toLowerCase() === v.trim().toLowerCase()) : undefined;
      if (q && says?.length === 1 && Object.values(ROLE_WORDS).includes(says[0]!.says ?? "")) setPointRole(p, id, q.name, now, says[0]!.says!);
    }
    return now;
  }
  function oncommit(row: GRow, c: string, v: string): string | void {
    if (v === row.cells[c]?.text) return;
    let key = row.id;
    if (run((p) => void (key = put(p, row.id, c as Col, v)))) return key;
  }
  let grid: DataGrid | undefined = $state();
  /** A terminal more: on its point, where it's one point's list; named as the plant's own, it's that one, shared. */
  function add(c?: string, v?: string): string | undefined {
    let key = "";
    return run((p) => {
      key = point === undefined ? newTerm(p, id) : pointTerm(p, id, point, c === "name" ? v : "");
      if (c && v?.trim()) key = put(p, key, c as Col, v);
    })
      ? key
      : undefined;
  }
  function newTerminal() {
    const k = add();
    if (k) void tick().then(() => grid?.editAt(k, "name"));
  }
  /**
   * Terminals set one after another, each found by where it is: a number set moves the key it's kept under, and one that had
   * that number has the key it left (v0.9 E843), so numbers pasted over each other's all land.
   */
  function setAll(p: Project, sets: { key: string; col: string; value: string }[]) {
    const now = new Map(sets.map((s) => [s.key, s.key]));
    for (const s of [...sets].sort((a, b) => Number(a.col === "role") - Number(b.col === "role"))) {
      const from = now.get(s.key)!;
      const to = put(p, from, s.col as Col, s.value);
      for (const [k, at] of now) if (at === to && to !== from) now.set(k, from);
      now.set(s.key, to);
    }
  }
  /** Cells pasted land as any grid's do (`landing`); past the last row, and whole rows from another's, a terminal more each. */
  function onpaste(_text: string, at: PasteAt) {
    const { sets, past, keys: ks } = landing(at);
    const more = linesOf(past, ks);
    const mine = sets.filter((s) => s.value);
    if (!mine.length && !more.length) return;
    run((p) => {
      const all = [...(at.cut ?? []), ...mine].map((s) => ({ key: s.row.id, col: s.col, value: s.value }));
      for (const v of more) {
        const key = point === undefined ? newTerm(p, id) : pointTerm(p, id, point, v.name ?? "");
        for (const k of ks) if (v[k]) all.push({ key, col: k, value: v[k]! });
      }
      setAll(p, all);
    });
  }
  const emptyChoices = (c: string): GChoices | undefined =>
    c === "name" ? names() : c === "point" && points.length ? { list: points.map((q) => ({ text: q.name })) } : c === "role" && of ? { strict: true, list: rolesFor(project, item, of).map((x) => ({ text: ROLE_WORDS[x.role], says: x.does })) } : undefined;
</script>

<!-- The page's keys stay the page's: what's pressed in a grid is the grid's. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="embed" class:tall style:height={tall ? undefined : `${(lock ? 28 : 54) + Math.max(3, keys.length) * 26 + 18}px`} onkeydown={(e) => e.key !== "Escape" && e.stopPropagation()}>
  <DataGrid
    bind:this={grid}
    groups={rows}
    {cols}
    label={of ? `${of.name}'s terminals` : "Its terminals"}
    {store}
    fitted
    {editable}
    {choices}
    {oncommit}
    oncommitmany={(rs, c, v) => void run((p) => setAll(p, rs.filter((r) => editable(r, c)).map((r) => ({ key: r.id, col: c, value: v }))))}
    onsetmany={(sets) => void run((p) => setAll(p, sets.map((s) => ({ key: s.row.id, col: s.col, value: s.value }))))}
    onempty={lock ? undefined : (_g, c, v) => add(c, v)}
    onadd={lock ? undefined : newTerminal}
    {emptyChoices}
    menuItems={() => (of || lock || points.length < 2 ? [] : [{ label: "Put them in their points' order", title: "Each point's terminals together, one shared with the first that has it", run: () => void run((p) => byPoint(p, id)) }])}
    ondeleterows={lock ? undefined : (rs) => void run((p) => (point === undefined ? deleteTerms(p, rs.map((r) => r.id), id) : rs.forEach((r) => offPoint(p, id, point!, r.id))))}
    onmove={of || lock ? undefined : (rs, dir) => void run((p) => moveTerms(p, rs.map((r) => r.id), dir, id))}
    onpaste={lock ? undefined : onpaste}
    flash={(s) => editor.flash(s)}
    undo={undoes ? () => editor.undo() : undefined}
    redo={undoes ? () => editor.redo() : undefined}
  />
</div>

<style>
  /* No frame of its own: it's part of the list it's in. */
  .embed {
    display: flex;
    /* Every row in sight, with room for the bar that slides it across. */
    max-height: 620px;
    overflow: hidden;
  }
  .embed.tall {
    flex: 1;
    min-height: 0;
    max-height: none;
  }
  /* A few rows need no foot of keys: a right-click has them. */
  .embed :global(.foot) {
    display: none;
  }
</style>
