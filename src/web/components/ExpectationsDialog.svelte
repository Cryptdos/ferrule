<script lang="ts">
  /**
   * The project's expectations (controller.md §6; E810, ruled 30 Dec 2026, 18:56): how the drawing should behave, judged live
   * in Simulate as it's operated. A line each on the grid, as Equipment has its points: what it's about, what it should be
   * or is never, and when; the picked one as a property list beside it. An interlock's own are read here, and changed on
   * its point.
   */
  import { untrack } from "svelte";
  import type { PlantItem } from "../../core/model";
  import { pointView } from "../../core/modules";
  import { deleteExpectation, plantLabel } from "../../core/ops";
  import { pickLine } from "../../core/picklist";
  import { channelSaid, findThing, things, type Thing } from "../../core/points";
  import { canShould, mostWhen, putRule, readRuleWord, ruleOf, ruleRows, ruleSaid, ruleWhole, ruleWord, ruleWords, setRuleRow, type Rule } from "../../core/rules";
  import type { Editor } from "../editor.svelte";
  import DataGrid, { type GCell, type GChoices, type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";
  import PropGrid from "./PropGrid.svelte";

  let { editor, judged, onclose }: { editor: Editor; /** How each stands in Simulate as it's operated now. */ judged?: Map<string, "ok" | "bad" | "wait">; onclose: () => void } = $props();
  /** Its window, folded to its bar when it goes to a part on the drawing (v0.9 E527). */
  let win: { fold: () => void } | undefined = $state();
  let grid: DataGrid | undefined = $state();

  const list = $derived(things(editor.project));
  const byRef = $derived(new Map(list.map((t) => [t.ref, t])));
  /** Lines begun and not whole yet: what, and no *when*. Kept here till they are, never in the project. */
  let begun: Rule[] = $state([]);
  const rules = $derived([...editor.project.expectations.map(ruleOf), ...begun]);
  const byId = $derived(new Map(rules.map((r) => [r.id, r])));

  type Col = "of" | "word" | "when" | "is" | "join" | "also" | "is2" | "note";
  const COLS = $derived<GCol[]>([
    { key: "of", label: "What", w: 210, drop: true },
    // While Simulate runs, how it stands, beside what it's about.
    ...(judged ? [{ key: "now", label: "Now", w: 80 }] : []),
    { key: "word", label: "Should be", w: 130, drop: true },
    { key: "when", label: "When", w: 210, drop: true },
    { key: "is", label: "Is", w: 90, drop: true },
    { key: "join", label: "And / or", w: 70, drop: true },
    { key: "also", label: "Also", w: 180, drop: true },
    { key: "is2", label: "Is", w: 90, drop: true },
    { key: "note", label: "Why", w: 180 },
  ]);
  const interlockAt = (r: Rule): PlantItem | undefined => (r.interlock ? editor.project.plant.find((p) => p.interlocks?.some((il) => il.id === r.interlock)) : undefined);
  const stateWord = (c: { ref: string; on: boolean }) => { const t = byRef.get(c.ref); return c.on ? (t?.onWord ?? "on") : (t?.offWord ?? "off"); };
  const nameOf = (ref: string) => (ref ? (byRef.get(ref)?.name ?? "(gone)") : "");
  const wordOf = (r: Rule) => ruleWords(byRef.get(r.of)).find((w) => w.value === ruleWord(r))?.label ?? "";
  const flags = $derived.by(() => {
    const m = new Map<string, { level: "error" | "warning"; says: string[] }>();
    for (const f of editor.findings) if (f.expectation && f.level !== "info") { const at = m.get(f.expectation) ?? { level: "warning" as const, says: [] }; if (f.level === "error") at.level = "error"; at.says.push(f.message); m.set(f.expectation, at); }
    return m;
  });
  const NOW = { ok: "as it should", bad: "not so", wait: "" } as const;

  function cellsOf(r: Rule): Record<string, GCell> {
    // One of a person's names two at most; an interlock's can name more, said together.
    const [a, ...also] = r.when;
    const b = also[0];
    const by = interlockAt(r);
    const lock = r.interlock ? { lock: { says: `Made by ${by ? `${plantLabel(by)}'s` : "an"} interlock: changed there.`, acts: by ? [{ label: "Go to it ↗", run: () => goToRule(r) }] : [] }, grey: true } : {};
    const none = { dead: true, title: r.never ? "A never names one thing beside what it's about" : "Pick what it's when first" };
    const gone = (ref: string | undefined): Partial<GCell> => (ref && !byRef.has(ref) ? { wrong: { says: "It names something that's no longer there" } } : {});
    return {
      of: { text: nameOf(r.of), strong: true, ...gone(r.of), ...(drawnAt(r.of) ? { go: "Go to it on its sheet" } : {}), ...lock },
      word: { text: wordOf(r), ...lock },
      when: { text: nameOf(a?.ref ?? ""), ...gone(a?.ref), ...(a ? {} : { ghost: "<when>", dot: { level: "todo" as const, title: "Say when: pick what it depends on" } }), ...lock },
      is: a ? { text: stateWord(a), ...lock } : { text: "", ...none },
      join: b || (r.never && r.join === "or") ? { text: r.join, ...lock } : { text: "", ...none, ...(r.never ? {} : { title: "One thing alone: pick another in Also" }) },
      also: (r.never && !b) || !a ? { text: "", ...none } : { text: also.map((c) => nameOf(c.ref)).join(", "), ...gone(b?.ref), ...lock },
      is2: b ? { text: [...new Set(also.map(stateWord))].join(", "), ...lock } : { text: "", ...none, ...(r.never ? {} : { title: "One thing alone: pick another in Also" }) },
      now: { text: NOW[judged?.get(r.id) ?? "wait"], ...(judged?.get(r.id) === "bad" ? { dot: { level: "error" as const, title: "It isn't so as the panel's operated now" } } : {}) },
      note: { text: r.note, ...(r.interlock ? lock : {}) },
    };
  }
  const groups = $derived<GGroup[]>([
    {
      key: "all",
      rows: rules.map((r): GRow => {
        const f = flags.get(r.id);
        return { id: r.id, cells: cellsOf(r), ...(f ? { mark: { level: f.level, n: f.says.length, title: f.says.join(" · "), dot: true } } : {}) };
      }),
      empty: { hint: "", cols: { of: "What it's about: a plant's point, a channel, a part on the drawing" }, ghost: { of: "<what>", word: "<should be>", when: "<when>" } },
    },
  ]);

  /** A channel's by its number, so what's on it is said beside it. */
  const onIt = (t: Thing) => { const at = pointOf(t.ref); return at?.item.module ? channelSaid(editor.project, at.item, at.point) : ""; };
  const thingsSay = (l: readonly Thing[]): GChoices["list"] => l.map((t) => ({ text: t.name, says: onIt(t), group: pickLine(t).kind === "plant" ? "Plant" : "Parts on the drawing" })).sort((a, b) => b.group.localeCompare(a.group) || a.text.localeCompare(b.text, undefined, { numeric: true }));
  function choices(row: GRow, c: string): GChoices | undefined {
    const r = byId.get(row.id);
    if (!r) return undefined;
    const states = (ref: string | undefined): GChoices => { const t = byRef.get(ref ?? ""); return { strict: true, list: [t?.onWord ?? "on", t?.offWord ?? "off"].map((text) => ({ text })) }; };
    switch (c as Col) {
      case "of":
        return { strict: true, list: thingsSay(list) };
      case "word":
        return { strict: true, ...(canShould(byRef.get(r.of)) ? {} : { head: "Should be is for an input: anything else is a never" }), list: ruleWords(byRef.get(r.of)).map((w) => ({ text: w.label })) };
      case "when":
      case "also": {
        const i = c === "when" ? 0 : 1;
        const other = [r.of, ...r.when.filter((_, k) => k !== i).map((x) => x.ref)];
        return { strict: true, list: [...(i ? [{ text: "None" }] : []), ...thingsSay(list.filter((t) => !other.includes(t.ref)))] };
      }
      case "is":
        return states(r.when[0]?.ref);
      case "is2":
        return states(r.when[1]?.ref);
      case "join":
        return { strict: true, list: [{ text: "and", says: "both of them" }, { text: "or", says: "either one" }] };
      default:
        return undefined;
    }
  }
  const editable = (row: GRow, c: string) => c !== "now" && !byId.get(row.id)?.interlock && !row.cells[c]?.dead;

  /** One cell set on a line, by its words; what can't be read is said, and nothing's changed. */
  function withCell(r: Rule, c: string, value: string): Rule | string {
    const v = value.trim();
    const thing = () => (v ? findThing(editor.project, v, list) : undefined);
    const cond = (i: number, on?: boolean): Rule | string => {
      const t = on === undefined ? thing() : undefined;
      if (on === undefined && v && !/^none$/i.test(v) && !t) return `${v} isn't a point or a part here`;
      const when = r.when.map((x) => ({ ...x }));
      if (on !== undefined) { if (when[i]) when[i]!.on = on; } else if (!t) when.splice(i, 1);
      else when[i] = { ref: t.ref, on: when[i]?.on ?? true };
      return { ...r, when: when.slice(0, mostWhen(r)) };
    };
    const off = (ref: string | undefined) => { const t = byRef.get(ref ?? ""); return v.toLowerCase() === (t?.offWord ?? "off").toLowerCase() || /^(off|0|no)$/i.test(v); };
    switch (c as Col) {
      case "of": {
        const t = thing();
        if (!t) return v ? `${v} isn't a point or a part here` : "It's about something: delete its row to take it away";
        return { ...r, of: t.ref, never: r.of ? r.never || !canShould(t) : !canShould(t), when: r.when.slice(0, canShould(t) && !r.never ? 2 : 1) };
      }
      case "word": {
        const w = readRuleWord(byRef.get(r.of), v);
        return w ? { ...r, ...w, when: r.when.slice(0, mostWhen(w)) } : `${v || "Nothing"} isn't one of ${ruleWords(byRef.get(r.of)).map((x) => x.label).join(", ")}`;
      }
      case "when":
        return cond(0);
      case "also":
        return cond(1);
      case "is":
        return cond(0, !off(r.when[0]?.ref));
      case "is2":
        return cond(1, !off(r.when[1]?.ref));
      case "join":
        return { ...r, join: /or/i.test(v) ? "or" : "and" };
      default:
        return { ...r, note: v };
    }
  }
  /** Lines as they'd be, put in together as one undo; one that isn't whole waits here. Each line's id after, by what it was. */
  function put(next: Rule[]): Map<string, string> {
    const now = new Map<string, string>();
    const whole = next.filter(ruleWhole);
    const ids: string[] = [];
    if (whole.length && !editor.apply((p) => whole.forEach((r) => ids.push(putRule(p, r, list))))) return now;
    whole.forEach((r, i) => now.set(r.id, ids[i]!));
    const done = new Set(whole.map((r) => r.id));
    const left = next.filter((r) => !done.has(r.id));
    begun = [...begun.filter((r) => !done.has(r.id)).map((r) => left.find((x) => x.id === r.id) ?? r), ...left.filter((r) => !begun.some((x) => x.id === r.id))];
    // One in the project already with its *when* taken off waits there as it was.
    if (left.some((r) => !r.id.startsWith("new:"))) (begun = begun.filter((r) => r.id.startsWith("new:"))), editor.flash("It's when something is so: pick another, or delete its row");
    return now;
  }
  function set(sets: { row: GRow; col: string; value: string }[]): Map<string, string> {
    const next = new Map<string, Rule>();
    let said = "";
    for (const s of sets) {
      const r = next.get(s.row.id) ?? byId.get(s.row.id);
      if (!r || !editable(s.row, s.col)) continue;
      const to = withCell(r, s.col, s.value);
      if (typeof to === "string") said ||= to;
      else next.set(r.id, to);
    }
    if (said) editor.flash(said, undefined, { tone: "warning" });
    return next.size ? put([...next.values()]) : new Map();
  }
  let made = 0;
  const begin = (over: Partial<Rule> = {}): Rule => ({ id: `new:${++made}`, of: "", never: false, on: true, when: [], join: "and", note: "", ...over });
  function onempty(_g: GGroup, c: string, value: string): string | void {
    if (c !== "of" || !value.trim()) return;
    const r = withCell(begin(), "of", value);
    if (typeof r === "string") return void editor.flash(r, undefined, { tone: "warning" });
    begun = [...begun, r];
    return r.id;
  }
  /** Lines pasted past the last are new ones, those that say what they're about. */
  function more(lines: Record<string, string>[]) {
    const left: string[] = [];
    let out = 0;
    const made = lines.flatMap((l) => {
      const r = (["of", "word", "when", "is", "join", "also", "is2", "note"] as const).reduce<Rule>((r, k) => { const to = l[k] ? withCell(r, k, l[k]!) : r; return typeof to === "string" ? (left.push(to), r) : to; }, begin());
      if (!r.of) out++;
      return r.of ? [r] : [];
    });
    if (made.length) put(made);
    if (left.length || out) editor.flash([made.length ? `${made.length} added` : "Nothing added", out ? `${out} line${out === 1 ? "" : "s"} left out` : ""].filter(Boolean).join(", ") + (left.length ? `: ${left[0]}${left.length > 1 ? `, and ${left.length - 1} more like it` : ""}` : ": each starts with what it's about"), undefined, { tone: "warning" });
  }
  function remove(rows: GRow[]) {
    const ids = new Set(rows.map((r) => r.id));
    begun = begun.filter((r) => !ids.has(r.id));
    const mine = rows.map((r) => byId.get(r.id)).filter((r): r is Rule => !!r && !r.id.startsWith("new:"));
    const kept = mine.filter((r) => r.interlock).length;
    if (mine.length > kept) editor.apply((p) => mine.forEach((r) => !r.interlock && deleteExpectation(p, r.id)));
    if (kept) editor.flash(`${kept === 1 ? "One's an interlock's: it goes" : `${kept} are interlocks': they go`} with the interlock, on its point`);
  }

  // --- The picked one ------------------------------------------------------------------------------------
  let pickedIds: string[] = $state(untrack(() => (editor.expectationPick ? [editor.expectationPick] : [])));
  // Check's *Show* says which.
  $effect(() => {
    const id = editor.expectationPick;
    if (id) (editor.expectationPick = ""), void Promise.resolve().then(() => grid?.pickCell(id, "of"));
  });
  const picked = $derived(pickedIds.length === 1 ? byId.get(pickedIds[0]!) : undefined);
  const onpick = (p: GPick) => (pickedIds = [...new Set(p.rows.map((x) => x.row.id))]);
  function change(id: string, value: string) {
    const r = picked && setRuleRow(picked, list, id, value);
    const to = r && put([r]).get(r.id);
    if (to && to !== r.id) void Promise.resolve().then(() => grid?.pickCell(to, "when"));
  }

  const pointOf = (ref: string) => { const m = /^plant:([^:]+):(.+)$/.exec(ref); const item = m ? editor.project.plant.find((p) => p.id === m[1]) : undefined; const point = item?.points?.find((q) => q.name === m![2]); return item && point ? { item, point } : undefined; };
  /** Where what a line's about is drawn: a part itself, a point's view. */
  function drawnAt(ref: string): string | undefined {
    const at = pointOf(ref);
    if (at) return pointView(editor.project, at.item, at.point)?.el.id;
    const id = ref.replace(/^el:/, "");
    return editor.project.pages.some((p) => p.elements.some((e) => e.id === id)) ? id : undefined;
  }
  function goTo(ref: string) {
    const id = drawnAt(ref);
    if (id) (editor.goTo(id), win?.fold());
  }
  /** Its point in Equipment, or its channel in Controller, on its *Expectations* or *Interlocks*. */
  function goToRule(r: Rule) {
    const by = interlockAt(r);
    const il = by?.interlocks?.find((x) => x.id === r.interlock);
    if (editor.goToExpectations(by && il ? `plant:${by.id}:${il.point}` : r.of)) (by && (editor.pointTab = "interlocks"), win?.fold());
  }
  const n = $derived(rules.length);
  const ils = $derived(rules.filter((r) => r.interlock).length);
</script>

<Modal bind:this={win} title="Expectations" store="expectations" width={1440} {onclose}>
  <div class="eview">
    <div class="gridbox">
      <DataGrid
        bind:this={grid}
        {groups}
        cols={COLS}
        label="Expectations"
        store="expectations"
        freeze="of"
        {editable}
        {choices}
        onset={(sets) => { const now = set(sets); return sets.length === 1 ? now.get(sets[0]!.row.id) : undefined; }}
        onpast={more}
        together={(fn) => editor.together(fn)}
        {onempty}
        emptyChoices={(c) => (c === "of" ? { strict: true, list: thingsSay(list) } : undefined)}
        ondeleterows={remove}
        ongo={(row) => goTo(byId.get(row.id)?.of ?? "")}
        {onpick}
        undo={() => editor.undo()}
        redo={() => editor.redo()}
        count="{n} expectation{n === 1 ? '' : 's'}{ils ? ` · ${ils} from interlocks` : ''}"
        flash={(s) => editor.flash(s)} />
    </div>
    <div class="side">
      {#if picked}
        <div class="head">
          <p class="reads">{ruleSaid(picked, list)}</p>
          {#if drawnAt(picked.of)}<button class="icon" title="Go to it on its sheet" aria-label="Go to it on its sheet" onclick={() => goTo(picked.of)}><Icon name="draft" size={14} /></button>{/if}
          {#if pointOf(picked.of) || picked.interlock}<button class="icon" title={picked.interlock ? "Go to its interlock, on its point" : "Go to its point"} aria-label="Go to its point" onclick={() => goToRule(picked)}><Icon name="design" size={14} /></button>{/if}
        </div>
        <div class="list">{#key picked.id}<PropGrid rows={ruleRows(picked, list, { about: true, says: flags.get(picked.id) })} plain onchange={change} label="The expectation picked" />{/key}</div>
      {:else}
        <p class="hint">
          {#if pickedIds.length > 1}{pickedIds.length} picked. Set a column for them all in the grid.
          {:else}What the drawing should do, judged in Simulate as you operate it. <strong>Should be</strong> is for an input, a plant's or a controller's: green when it is, red when it isn't. <strong>Never</strong> is for anything: a changeover's two contactors, a fan running while its damper's shut. Pick what it's about in the empty row.{/if}
        </p>
      {/if}
    </div>
  </div>
</Modal>

<style>
  .eview {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 330px;
    grid-template-rows: minmax(0, 1fr);
    height: min(560px, calc(100vh - 220px));
    min-height: 280px;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .gridbox {
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .side {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-left: 1px solid var(--line);
  }
  .head {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .reads {
    flex: 1;
    margin: 0;
    font-weight: 600;
  }
  .list {
    flex: 1;
    min-height: 0;
  }
  .hint {
    margin: 0;
    padding: 10px;
    font-size: 12px;
    color: var(--text-2);
  }
</style>
