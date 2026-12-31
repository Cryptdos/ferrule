<script lang="ts">
  /**
   * A point's *Expectations* or its *Interlocks* (v0.8 E347), as the property grid has everything else (E810): a heading
   * each, its rows under it, *Delete* at the heading's right. A blank one's there where there are none, and *+* starts
   * another: it's kept once it says when. An interlock's own expectations are its, and aren't shown apart.
   */
  import { addInterlock, deleteInterlock, interlockable, setInterlockWhen } from "../../core/design";
  import type { GridRow } from "../../core/grid";
  import { MAX_CONDITIONS } from "../../core/interlocks";
  import type { IoPoint, PlantItem } from "../../core/model";
  import { deleteExpectation } from "../../core/ops";
  import { pointRef, things } from "../../core/points";
  import { canShould, facing, putRule, ruleOf, ruleRows, ruleWhole, setRuleRow, type Rule } from "../../core/rules";
  import { setWhen, whenRows } from "../../core/whenrows";
  import { untrack } from "svelte";
  import type { Editor } from "../editor.svelte";
  import PropGrid from "./PropGrid.svelte";

  let { editor, mode, plant, point, bare = false }: { editor: Editor; mode: "interlock" | "expectation"; plant: PlantItem; point: IoPoint; /** Its rows alone, as tall as they are, under a heading of its owner's. */ bare?: boolean } = $props();

  const self = $derived(pointRef(plant.id, point.name));
  const list = $derived(things(editor.project));
  const me = $derived(list.find((t) => t.ref === self));
  const one = $derived(mode === "interlock" ? "Interlock" : "Expectation");
  const can = $derived(mode === "interlock" ? interlockable(point.form) : !!me);

  const ils = $derived((plant.interlocks ?? []).filter((il) => il.point === point.name));
  const rules = $derived(editor.project.expectations.filter((x) => !x.interlock && (x.point === self || (x.kind === "never" && x.when.some((c) => c.ref === self)))).map((e) => facing(ruleOf(e), self)));
  /** The one begun and not whole yet: kept here till it says when, never in the project. */
  let begun: Rule | undefined = $state();
  let asked = $state(false);
  const blank = $derived<Rule>({ id: "new:1", of: self, never: !canShould(me), on: true, when: [], join: "and", note: "" });
  const n = $derived(mode === "interlock" ? ils.length : rules.length);
  const draft = $derived(can && (asked || !n) ? (begun?.of === self ? begun : blank) : undefined);

  const says = (ids: string[]) => {
    const fs = editor.findings.filter((f) => f.level !== "info" && f.expectation && ids.includes(f.expectation));
    return fs.length ? { level: fs.some((f) => f.level === "error") ? ("error" as const) : ("warning" as const), says: fs.map((f) => f.message) } : undefined;
  };
  const headed = (i: number) => (n + (draft ? 1 : 0) > 1 ? `${one} ${i + 1}` : one);
  type Line = { key: string; category: string; rows: GridRow[]; drop?: () => void; set: (id: string, value: string) => void };
  const lines = $derived.by((): Line[] => {
    if (mode === "expectation")
      return [...rules, ...(draft ? [draft] : [])].map((r, i) => {
        const [key, category, isNew] = [`${r.id}.`, headed(i), r.id.startsWith("new:")];
        return {
          key,
          category,
          rows: ruleRows(r, list, { key, category, says: isNew ? undefined : says([r.id]) }),
          drop: isNew ? (n ? () => (asked = false, begun = undefined) : undefined) : () => editor.apply((p) => deleteExpectation(p, r.id)),
          set: (id, value) => {
            const to = setRuleRow(r, list, id, value, key);
            if (!to) return;
            if (ruleWhole(to)) return void (editor.apply((p) => void putRule(p, to, list)) && isNew && ((begun = undefined), (asked = false)));
            if (isNew) begun = to;
            else editor.flash("It's when something is so: pick another, or delete it");
          },
        };
      });
    const others = list.filter((t) => t.ref !== self);
    return [...ils, ...(draft ? [undefined] : [])].map((il, i) => {
      const [key, category] = [`${il?.id ?? "new"}.`, headed(i)];
      const [when, join] = [il?.when ?? [], il?.join ?? "or"];
      const found = il && says(editor.project.expectations.filter((x) => x.interlock === il.id).map((x) => x.id));
      const rows = whenRows(others, when, join, { label: "Never on while", why: "A hardwired interlock: Simulate shows it red if it's ever on while this is so", most: MAX_CONDITIONS, category, key, joins: { and: "all of them", or: "any of them", why: "Held off while any of them is so, or only while all of them are" } });
      if (found) rows[0]!.check = { level: found.level, why: found.says.join(". ") };
      return {
        key,
        category,
        rows,
        drop: il ? () => editor.apply((p) => deleteInterlock(p, plant.id, il.id)) : n ? () => (asked = false) : undefined,
        set: (id, value) => {
          const to = setWhen(when, join, id, value, key);
          if (!to) return;
          if (!to.when.length) return void (il && editor.flash("An interlock is while something is so: pick another, or delete it"));
          if (il) editor.apply((p) => setInterlockWhen(p, plant.id, il.id, to.when, to.join));
          else if (editor.apply((p) => void addInterlock(p, plant.id, point.name, to.when[0]!))) asked = false;
        },
      };
    });
  });
  const rows = $derived(lines.flatMap((l) => l.rows));
  const actions = $derived(Object.fromEntries(lines.flatMap((l) => (l.drop ? [[l.category, { label: "Delete", title: l.key.startsWith("new") ? "Leave this one" : mode === "interlock" ? "Delete this interlock and its expectations" : "Delete this expectation", run: l.drop }]] : []))));
  /** Under a heading of its owner's with none set, folded to its name till it's wanted. */
  const shut = untrack(() => (bare && !n ? [headed(0)] : []));
  const onchange = (id: string, value: string) => lines.find((l) => id.startsWith(l.key))?.set(id, value);
</script>

{#if can || n}
  <PropGrid {rows} plain {bare} {shut} {actions} {onchange} label="{point.name}'s {one.toLowerCase()}s">
    {#snippet foot()}
      <div class="acts">
        {#if n && !draft && can}<button class="link" onclick={() => (asked = true)} title={mode === "interlock" ? "Something else this is never on while" : "Something else it should do, or never does"}>+ {one}</button>{/if}
        <span class="grow"></span>
        {#if mode === "expectation"}<button class="link" onclick={() => (editor.open.expectations = true)} title="The whole panel's expectations, on one grid">All the panel's ↗</button>{/if}
      </div>
    {/snippet}
  </PropGrid>
{:else}
  <p class="hint">It can't be on or off, so it can't be interlocked.</p>
{/if}

<style>
  .acts {
    display: flex;
    gap: 12px;
    padding: 3px 4px;
    border-top: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 4px 0 8px;
    padding: 6px 10px;
  }
</style>
