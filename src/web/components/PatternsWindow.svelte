<script lang="ts">
  /**
   * Description patterns (E706): every shape of tag in the project in one list, with its pattern or without; the one
   * picked set up beside it from the plant that drives it, and every tag it reads in a third column with what it gives.
   */
  import { untrack } from "svelte";
  import { descGaps, descState, fits, followAgain, makeManual, newEndings, shapeKey, shapeName, unreadParts } from "../../core/descfromtag";
  import type { PlantItem } from "../../core/model";
  import { rowState } from "../descstep";
  import type { Editor } from "../editor.svelte";
  import DescFromTag from "./DescFromTag.svelte";
  import { updatePlant } from "../../core/ops";
  import DataGrid, { type GCol, type GGroup, type GPick, type GRow } from "./DataGrid.svelte";
  import Modal from "./Modal.svelte";

  let { editor, plant = "", onclose }: { editor: Editor; /** The plant it's opened from: its shape picked, itself the driver shown. */ plant?: string; onclose: () => void } = $props();

  const field = $derived(editor.project.plant.filter((p) => !p.module && !p.equipment && p.tag));
  const shapes = $derived.by(() => {
    const by = new Map<string, PlantItem[]>();
    for (const p of field) {
      const k = shapeKey(p.tag);
      if (k) by.set(k, [...(by.get(k) ?? []), p]);
    }
    return [...by].map(([key, list]) => {
      const pat = editor.project.tagPatterns?.[key];
      const review = editor.project.tagReview?.[key];
      const gaps = list.filter((p) => descGaps(editor.project, p).length).length;
      const empty = list.filter((p) => !p.description).length;
      // Tags its pattern doesn't read (E754): theirs to add, or to leave as they're typed.
      const outside = pat && !review ? list.filter((p) => !fits(pat, p.tag)).length : 0;
      const state = review ? "to review" : pat ? (gaps ? `${gaps} to set` : outside ? `${outside} outside` : "set") : "none";
      return { key, list, pat, review, gaps, empty, state };
    }).sort((a, b) => b.list.length - a.list.length || a.key.localeCompare(b.key));
  });
  const loose = $derived(field.filter((p) => !shapeKey(p.tag)));
  let picked = $state(untrack(() => shapeKey(editor.project.plant.find((p) => p.id === plant)?.tag ?? "") ?? ""));
  const shape = $derived(shapes.find((s) => s.key === picked) ?? shapes[0]);
  let chosen: Record<string, string> = $state(untrack(() => { const k = shapeKey(editor.project.plant.find((p) => p.id === plant)?.tag ?? ""); return k ? { [k]: plant } : {}; }));
  /** The plant whose description it's set up from: the one picked, else its teacher, else the first with words. */
  const driver = $derived.by(() => {
    if (!shape) return undefined;
    const is = (id?: string) => (id ? shape.list.find((p) => p.id === id) : undefined);
    return is(chosen[shape.key]) ?? is(shape.review?.from) ?? is(shape.pat?.from) ?? shape.list.find((p) => p.description) ?? shape.list[0];
  });
  const drive = (id: string) => shape && (chosen = { ...chosen, [shape.key]: id });
  /** Out of its pattern, its words kept as they are and its own from now on; or following it again. */
  const canDrop = (p: PlantItem) => descState(editor.project, p) === "inferred";
  const canFollow = (p: PlantItem) => !!shape?.pat && !shape.review && descState(editor.project, p) === "manual" && fits(shape.pat, p.tag);
  /** Done to the row pressed, or to every row picked where it's one of them: one undo. */
  function each(ids: string[], can: (p: PlantItem) => boolean, run: typeof makeManual) {
    const them = (shape?.list ?? []).filter((p) => ids.includes(p.id) && can(p));
    if (them.length) editor.apply((proj) => them.forEach((x) => run(proj, x.id)));
  }
  let pickedIds: string[] = $state([]);
  const with_ = (id: string) => (pickedIds.includes(id) ? pickedIds : [id]);
  const isOut = (p: PlantItem) => !!shape?.pat && !shape.review && !fits(shape.pat, p.tag);
  const says = (p: PlantItem) => isOut(p) ? { text: "outside", kind: "toset" as const, title: `Its pattern doesn't read ${unreadParts(shape!.pat!, p.tag).map((x) => x.text).join(" and ")}, so it isn't inferred from it` } : rowState(editor.project, p) ?? (p.description ? { text: "manual", kind: "manual" as const, title: "Typed: its shape has no pattern" } : { text: "none", kind: "toset" as const, title: "No description yet" });
  /** What it gives, a row a plant, on the grid every table is: sorted, filtered and picked as any. */
  const COLS: GCol[] = [
    { key: "tag", label: "Tag", w: 132 },
    { key: "description", label: "Description", w: 240 },
    { key: "state", label: "It's", w: 96 },
    { key: "follow", label: "Its pattern", w: 112 },
    { key: "driver", label: "Driver", w: 62 },
  ];
  const gives: GGroup[] = $derived([
    {
      key: "",
      rows: (shape?.list ?? []).map((p, i): GRow => {
        const st = says(p);
        const [drop, back, drives] = [canDrop(p), canFollow(p), p.id === driver?.id];
        return {
          id: p.id,
          n: i + 1,
          cells: {
            tag: { text: p.tag, strong: true },
            description: { text: p.description, ghost: "none yet" },
            state: { text: st.text, title: st.title, chip: { text: st.text, kind: st.kind, title: st.title } },
            follow: { text: "", ...(drop ? { act: { text: "Make manual", title: "Out of the pattern: its words stay as they are, yours to type, and the pattern leaves it alone. Several picked, all of them" } } : isOut(p) && newEndings(editor.project, p).length ? { act: { text: "Add ending", title: "Its ending's new to the pattern: say what it is, and it follows it" } } : back ? { act: { text: "Follow again", title: "Back in the pattern: its words become what the pattern gives its tag. Several picked, all of them" } } : {}) },
            driver: drives ? { text: "Driver", grey: true, title: "The pattern is set up from this one" } : { text: "", act: { text: "Drive it", title: "Set the pattern up from this one" } },
          },
        };
      }),
    },
  ]);
  function act(row: GRow, c: string) {
    const p = shape?.list.find((x) => x.id === row.id);
    if (!p) return;
    if (c === "driver" || (c === "follow" && isOut(p))) drive(p.id);
    else if (canDrop(p)) each(with_(p.id), canDrop, makeManual);
    else each(with_(p.id), canFollow, followAgain);
  }
  /** Typed over, a description is its own; the driver's is what the pattern's read from. */
  function type(row: GRow, _c: string, v: string) {
    if (v !== row.cells.description!.text) editor.apply((x) => updatePlant(x, row.id, { description: v }));
  }
  function menuItems(pick: GPick) {
    const ids = pick.rows.map((x) => x.row.id);
    const [a, b] = [canDrop, canFollow].map((f) => (shape?.list ?? []).filter((p) => ids.includes(p.id) && f(p)).length);
    return [
      { label: `Make ${a! > 1 ? `${a} ` : ""}manual`, off: !a, run: () => each(ids, canDrop, makeManual), title: "Their words stay as they are, and the pattern leaves them alone" },
      { label: `Follow ${b! > 1 ? `${b} ` : ""}again`, off: !b, run: () => each(ids, canFollow, followAgain), title: "Their words become what the pattern gives their tags" },
      { label: "Drive it", off: ids.length !== 1 || ids[0] === driver?.id, run: () => drive(ids[0]!), title: "Set the pattern up from this one" },
    ];
  }
</script>

<Modal title="Patterns" store="patterns3" width={1560} {onclose}>
  <div class="pw"><div class="cols">
    <div class="shapes" role="listbox" aria-label="The shapes of tag">
      {#each shapes as s (s.key)}
        <button role="option" aria-selected={s.key === shape?.key} class:on={s.key === shape?.key} onclick={() => (picked = s.key)}>
          <span class="top"><strong>{shapeName(s.key)}</strong><span class="pill" class:good={s.state === "set"} class:warn={s.state !== "set" && s.state !== "none"}>{s.state === "none" ? "no pattern" : s.state}</span></span>
          <span class="hint">{s.list.length} plant · e.g. {s.list[0]!.tag}{s.empty ? ` · ${s.empty} with no description` : ""}</span>
        </button>
      {:else}<p class="hint pad">No tags of more than one part yet.</p>{/each}
      {#if loose.length}<p class="hint pad" title={loose.map((p) => p.tag).join(", ")}>{loose.length} tag{loose.length === 1 ? " is" : "s are"} one word, with no parts to read: {loose.slice(0, 3).map((p) => p.tag).join(", ")}{loose.length > 3 ? "…" : ""}</p>{/if}
    </div>
    {#if shape && driver}
      <div class="one">
        {#key driver.id}<DescFromTag {editor} plant={driver} />{/key}
      </div>
      <div class="gives">
        <DataGrid groups={gives} cols={COLS} label="What it gives" store="patterns" editable={(_r, c) => c === "description"} oncommit={type} onsetmany={(sets) => editor.apply((x) => sets.forEach((q) => updatePlant(x, q.row.id, { description: q.value })))} onact={act} {menuItems} onpick={(p) => (pickedIds = p.rows.map((x) => x.row.id))} count="{shape.list.length} plant" flash={(m) => editor.flash(m)} undo={() => editor.undo()} redo={() => editor.redo()} />
      </div>
    {/if}
  </div></div>
</Modal>

<style>
  .pw {
    container-type: inline-size;
    flex: 1;
  }
  .cols {
    display: grid;
    grid-template-columns: 230px minmax(0, 1fr) minmax(0, 1.3fr);
    grid-template-rows: minmax(0, 1fr);
    gap: 14px;
    height: min(74vh, 760px);
    min-height: 0;
    font-size: 13px;
  }
  .shapes {
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 4px;
  }
  .shapes button {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
    padding: 7px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
  }
  .shapes button.on {
    background: var(--picked);
  }
  .top {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }
  .one {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 0;
    overflow: auto;
  }
  .gives {
    border: 1px solid var(--line);
    border-radius: 4px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    min-width: 0;
  }
  /* Too narrow for three: what it gives goes back under its pattern. */
  @container (max-width: 1080px) {
    .cols {
      grid-template-columns: 230px minmax(0, 1fr);
      grid-template-rows: minmax(0, 1.3fr) minmax(0, 1fr);
    }
    .shapes {
      grid-row: 1 / 3;
    }
  }
  .hint {
    margin: 0;
    font-size: 12px;
    color: var(--text-3);
  }
  .pad {
    padding: 8px 10px;
  }
  .pill {
    font-size: 10px;
    line-height: 14px;
    padding: 0 6px;
    border: 1px solid var(--line-strong);
    border-radius: 7px;
    color: var(--text-2);
    white-space: nowrap;
  }
  .pill.good {
    color: var(--good);
    border-color: var(--good);
  }
  .pill.warn {
    color: var(--warn);
    border-color: var(--warn);
  }
</style>
