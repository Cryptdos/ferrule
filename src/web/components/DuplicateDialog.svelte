<script lang="ts">
  /**
   * Duplicate ×n by ranges (v0.9 E314; design-v0.4 §3 before it): the picked plant, one or a group, copied once for
   * each tag its ranges give. The first's tag shows as its parts; a range changes some and counts one; every copy is
   * listed, each with its icons: edit its tag, split it or add the next letter below it, drop it. A tag already in the
   * project is marked and skipped. *Create* makes them all, as one undo.
   */
  import { onMount, tick, untrack } from "svelte";
  import { addSystem, duplicateAsTagged, duplicatePlant, setPlantDesign } from "../../core/design";
  import { plantLabel } from "../../core/ops";
  import { tagTyping } from "../../core/tagform";
  import { alongside, firstRange, joinParts, lettered, rangeRows, rangesOfPattern, setRanges, tagParts, type RangeRow, type TagRange } from "../../core/tagranges";
  import { copiesAsSet, copiesOnNetwork, netOfCopy } from "../../core/netcopies";
  import { setSetTags, setWhat, takenTags } from "../../core/runs";
  import type { Editor } from "../editor.svelte";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";
  import SystemPick from "./SystemPick.svelte";

  let { editor, onclose, setOf }: { editor: Editor; onclose: () => void; setOf?: { net: string; id: string } } = $props();

  /**
   * A set's tags (v0.9 E671, as on the network board): this window for a set on a network, its tags by the same ranges
   * and listed, written back to the set; its tags alone, as Duplicate counts them (v0.9 E678). No plant is made.
   */
  const setNet = $derived(setOf ? (editor.project.networks ?? []).find((n) => n.id === setOf.net) : undefined);
  const theSet = $derived(setNet?.sets?.find((x) => x.id === setOf!.id));
  const setMode = $derived(!!theSet);
  /** The picked plant, or the one plant of them whose row's ··· opened it (v0.9 E385). */
  const from = $derived(editor.duplicateOf.length ? editor.duplicateOf : editor.designPick.plant);
  const rows = $derived(setMode ? [] : editor.project.plant.filter((p) => !p.module && from.includes(p.id)));
  /** The first picked plant's tag, its parts between the hyphens: the ranges are built from them; a set's first tag. */
  const base = $derived(tagParts(theSet ? (theSet.names?.[0]?.tag ?? theSet.tagFrom) : (rows[0]?.tag ?? "")));
  /** Its ranges as typed, where they split at its first tag's hyphens (v0.9 E671); else it counts on from its first. */
  const typedFits = $derived(!theSet?.pattern || !!rangesOfPattern(base, theSet.pattern)?.length);
  /** The last of a tag's parts that's a number, letters after it included (*08B*), from `from` on; -1 for none. */
  function lastNumber(parts: string[], from = 0): number {
    for (let i = parts.length - 1; i >= from; i--) if (/^\d+[A-Z]*$/.test(parts[i]!)) return i;
    return -1;
  }
  /** The tag's unit (v0.9 E295): its last number, letters after it included, never its first part. */
  const unitAt = $derived(lastNumber(base, 1));

  /** A range, and what was done to its copies: by the tag it gives, the rows it became (split, a letter added, edited, dropped). */
  interface Range extends TagRange {
    rows: Record<string, RangeRow[]>;
    /** Its own *Put in* (v0.9 E365): a system for its copies, one made here as now; none set, the original's. */
    into?: string;
    newSystem?: string;
  }
  let ranges: Range[] = $state([]);
  /** The range being edited. */
  let open = $state(0);
  /** Their tags left blank, for Renumber (v0.4.x T8), n copies: the ranges aside. */
  let blank = $state(false);
  let blankCopies = $state(1);
  let shownFor: string | null = null;
  $effect(() => {
    const key = base.join("-");
    untrack(() => {
      if (key === shownFor) return;
      shownFor = key;
      ranges = base.length ? (theSet ? setRanges(base, theSet) : [firstRange(base)]).map((r) => ({ ...r, rows: {} })) : [];
      open = 0;
      blank = !base.length;
    });
  });

  let dlg: HTMLDivElement | undefined = $state();
  async function focusBox(k: string) {
    await tick();
    const el = dlg?.querySelector<HTMLInputElement>(`[data-k="${k}"]`);
    el?.focus();
    el?.select();
  }
  // Opened from the grid's keys, it takes the keyboard: how far to count is typed straight away, and Enter makes them.
  onMount(() => void focusBox("to"));
  function boxKey(e: KeyboardEvent) {
    if (e.key !== "Enter" || !(e.target as HTMLElement).matches("[data-k='from'], [data-k='to'], [data-k='by']") || !made || tooMany) return;
    e.preventDefault();
    go();
  }
  const isNum = (v: string) => /^\d+$/.test(v);
  /** The next of a number, as wide (*02* gives *03*). */
  const nextOf = (v: string) => (/^\d+$/.test(v) ? String(Number(v) + 1).padStart(v.length, "0") : v);

  /**
   * A part clicked (v0.9 E314), in its tag or in a range: in the range being edited, a number counts where none does
   * yet, and anything else is changed, its box focused; one already counting or changed has its box focused.
   */
  function clickPart(i: number, ri = open) {
    if (!ranges.length) addRange();
    open = Math.min(ri, ranges.length - 1);
    const r = ranges[open]!;
    if (r.count?.at === i) return focusBox("from");
    if (r.changes[i] !== undefined) return focusBox(`change-${i}`);
    if (!r.count && /^\d+$/.test(base[i]!)) {
      r.count = { at: i, from: nextOf(base[i]!), to: nextOf(base[i]!), by: 1 };
      return focusBox("from");
    }
    r.changes[i] = base[i]!;
    focusBox(`change-${i}`);
  }
  /** A changed part made the one that counts, from what it was changed to. */
  function countIt(i: number) {
    const r = ranges[open]!;
    const from = r.changes[i] || base[i]!;
    delete r.changes[i];
    r.count = { at: i, from, to: from, by: 1 };
    focusBox("to");
  }
  /** Another range, starting as the one being edited, to change: *S* to *E*, *15* to *11*. */
  function addRange() {
    const r = ranges[open];
    ranges.push(r ? { changes: { ...r.changes }, count: r.count ? { ...r.count } : null, rows: {}, ...(r.into !== undefined ? { into: r.into } : {}) } : { ...firstRange(base), rows: {} });
    open = ranges.length - 1;
  }
  function removeRange(ri: number) {
    ranges.splice(ri, 1);
    open = Math.max(0, Math.min(open > ri ? open - 1 : open, ranges.length - 1));
  }

  /** A copy as listed: its range, the tag its range gave (`key`) and its place among what that became. */
  interface Copy {
    range: number;
    key: string;
    j: number;
    parts: string[];
    tag: string;
    /** The others picked with the first: their copies' tags, following its changes; "" can't follow, left empty. */
    others: { tag: string; taken: boolean }[];
    state: "make" | "taken" | "listed" | "dropped";
  }
  // A set's tags against the plant's and every other set's (v0.9 E671).
  const inProject = $derived(theSet ? takenTags(editor.project, theSet.id) : new Set(editor.project.plant.map((p) => p.tag).filter(Boolean)));
  const copies: Copy[] = $derived.by(() => {
    const listed = new Set<string>();
    const out: Copy[] = [];
    ranges.forEach((r, ri) => {
      for (const g of rangeRows(base, r)) {
        const key = joinParts(g.parts);
        (r.rows[key] ?? [{ parts: g.parts }]).forEach((x, j) => {
          const tag = joinParts(x.parts);
          const c: Copy = { range: ri, key, j, parts: x.parts, tag, others: [], state: "make" };
          if (x.dropped) c.state = "dropped";
          else if (inProject.has(tag)) c.state = "taken";
          else if (listed.has(tag)) c.state = "listed";
          else {
            listed.add(tag);
            c.others = rows.slice(1).map((o) => {
              const t = alongside(base, x.parts, o.tag ?? "");
              const taken = !!t && (inProject.has(t) || listed.has(t));
              if (t && !taken) listed.add(t);
              return { tag: t, taken };
            });
          }
          out.push(c);
        });
      }
    });
    return out;
  });
  const toMake = $derived(copies.filter((c) => c.state === "make"));
  const made = $derived(blank ? Math.max(1, Math.min(200, Math.floor(blankCopies) || 1)) : toMake.length);
  const skipped = $derived(copies.filter((c) => c.state === "taken").length);
  const twice = $derived(copies.filter((c) => c.state === "listed").length);
  const dropped = $derived(copies.filter((c) => c.state === "dropped").length);
  const tooMany = $derived(!blank && toMake.length > 200);

  /** What a closed range says: *N changed to S · the unit counts 01 to 15*. */
  function said(r: Range): string {
    const bits = Object.entries(r.changes)
      .filter(([i, v]) => v && v !== base[Number(i)])
      .map(([i, v]) => `${base[Number(i)]} changed to ${v}`);
    if (r.count) {
      const what = r.count.at === unitAt ? "the unit" : base[r.count.at];
      bits.push(`${what} counts ${r.count.from}${r.count.to !== r.count.from ? ` to ${r.count.to}` : ""}${r.count.by > 1 ? ` by ${r.count.by}` : ""}`);
    }
    return bits.join(" · ") || "Nothing changed yet: click a part of its tag";
  }
  /** A range's heading in the list: *Range 1 · FCU-04-S-01 to 15 · 15*, its tag up to the part that counts. */
  function heading(r: Range, ri: number): string {
    const all = rangeRows(base, r);
    if (!all.length) return `Range ${ri + 1}`;
    if (!r.count || all.length < 2) return `Range ${ri + 1} · ${joinParts(all[0]!.parts)} · ${all.length}`;
    return `Range ${ri + 1} · ${joinParts(all[0]!.parts.slice(0, r.count.at + 1))} to ${all[all.length - 1]!.parts[r.count.at]} · ${all.length}`;
  }
  /** A range's count: how many tags it gives (*01 to 15*, 15). */
  const countOf = (ri: number) => rangeRows(base, ranges[ri]!).length;

  /** Where a copy is split or given its next letter: the counting part, or its last number. */
  function letterAt(c: Copy): number {
    const r = ranges[c.range]!;
    if (r.count && c.parts.length === base.length) return r.count.at;
    return lastNumber(c.parts);
  }
  function letterHint(c: Copy): string {
    const at = letterAt(c);
    if (at < 0) return "";
    const l = lettered(c.parts[at]!);
    return "split" in l ? `Split it into ${l.split[0]} and ${l.split[1]}` : `Add the next letter below it: ${nextFree(c, at)}`;
  }
  /** What a range's tag became, as it's kept (read back through the state, so a change to it is seen). */
  function listOf(c: Copy): RangeRow[] {
    const r = ranges[c.range]!;
    if (!r.rows[c.key]) r.rows[c.key] = rangeRows(base, r).filter((g) => joinParts(g.parts) === c.key).map((g) => ({ parts: [...g.parts] }));
    return r.rows[c.key]!;
  }
  /** The next letter after a copy's that none of its fellows has (*03A* gives *03B*, or *03C* where *03B* is there). */
  function nextFree(c: Copy, at: number): string {
    const have = new Set((ranges[c.range]!.rows[c.key] ?? [{ parts: c.parts }]).map((x) => x.parts[at]));
    let v = c.parts[at]!;
    do {
      const l = lettered(v);
      if ("split" in l) return l.split[1];
      v = l.next;
    } while (have.has(v));
    return v;
  }
  /** The copy's icon: *03* becomes *03A* and *03B*; *03A* gets *03B* below it. */
  function letter(c: Copy) {
    const at = letterAt(c);
    if (at < 0) return;
    const list = listOf(c);
    const l = lettered(c.parts[at]!);
    const make = (v: string) => ({ parts: c.parts.map((p, i) => (i === at ? v : p)) });
    if ("split" in l) list.splice(c.j, 1, make(l.split[0]), make(l.split[1]));
    else list.splice(c.j + 1, 0, make(nextFree(c, at)));
  }
  /** E707: a count as wide as the tag's own (*1* is *01*); the wheel steps it. */
  function pad(r: Range) {
    if (!r.count) return;
    const w = base[r.count.at]!.match(/^\d+/)?.[0].length ?? 0;
    for (const k of ["from", "to"] as const) if (isNum(r.count[k])) r.count[k] = r.count[k].padStart(w, "0");
  }
  function wheel(e: WheelEvent, r: Range, k: "from" | "to") {
    if (!r.count || document.activeElement !== e.currentTarget || !isNum(r.count[k])) return;
    e.preventDefault();
    r.count[k] = String(Math.max(0, Number(r.count[k]) + (e.deltaY < 0 ? 1 : -1)));
    pad(r);
  }
  function drop(c: Copy, on: boolean) {
    const list = listOf(c);
    // E707: a half of a split dropped joins it back: 03A and 03B are 03 again.
    const at = letterAt(c);
    if (on && at >= 0 && list.length === 2 && !list.some((x) => x.dropped)) {
      const [a, b] = list.map((x) => x.parts[at]!);
      if (/^\d+A$/.test(a!) && b === a!.slice(0, -1) + "B") {
        delete ranges[c.range]!.rows[c.key];
        return;
      }
    }
    list[c.j] = { ...list[c.j]!, dropped: on };
    if (!on) delete list[c.j]!.dropped;
  }
  /** A copy's tag edited in place (*03* to *03A*): capitals and hyphens as typed (E301). */
  let editing: { range: number; key: string; j: number; value: string } | null = $state(null);
  function edit(c: Copy) {
    editing = { range: c.range, key: c.key, j: c.j, value: c.tag };
    focusBox("row");
  }
  function saveEdit() {
    const e = editing;
    editing = null;
    if (!e) return;
    const parts = tagParts(e.value);
    const c = copies.find((x) => x.range === e.range && x.key === e.key && x.j === e.j);
    if (!c || !parts.length || joinParts(parts) === c.tag) return;
    const list = listOf(c);
    list[c.j] = { parts };
  }
  const isEditing = (c: Copy) => !!editing && editing.range === c.range && editing.key === c.key && editing.j === c.j;

  /**
   * On its network (v0.9 E421): copying a device on a network, the copies are kept *each on its own* or as *a set*, one
   * row on its network opening to a row each, counting their tags alone (v0.9 E678: their addresses counted on, checked
   * and widened went, as on the network board). Shown for one plant picked that's on a network.
   */
  const netPlant = $derived(rows.length === 1 ? rows[0] : undefined);
  const net = $derived(netOfCopy(editor.project, netPlant));
  let keepAs: "each" | "set" = $state("each");
  let keptFor = "";
  $effect(() => {
    const k = `${netPlant?.id ?? ""}|${net?.id ?? ""}`;
    untrack(() => {
      if (k === keptFor) return;
      keptFor = k;
      keepAs = "each";
    });
  });

  /** *Put copies in:* (v0.9 E302): to start, the original's system; another picked, or one made here, with the copies. */
  const systems = $derived(editor.project.systems ?? []);
  let into: string | undefined = $state(undefined);
  let newSystem = $state("");
  const shownInto = $derived(into ?? rows[0]?.system ?? "");

  /** The systems made here, by *Put copies in* or a range's *Put in* (v0.9 E365), offered to every range. */
  const madeHere = $derived([...new Set([newSystem, ...ranges.map((r) => r.newSystem ?? "")].filter((x) => x && !systems.includes(x)))]);
  function go() {
    if (!made || tooMany) return;
    // A set's tags written back to it (v0.9 E671): its tags alone.
    if (theSet && setNet) {
      const tags = toMake.map((c) => c.tag);
      const at = { net: setNet.id, id: theSet.id };
      if (!editor.apply((p) => setSetTags(p, at.net, at.id, tags))) return;
      editor.flash(`${tags.length} tag${tags.length === 1 ? "" : "s"} for the set on ${setNet.name}`);
      onclose();
      return;
    }
    let ids: string[] = [];
    let untagged = 0;
    // As a set (v0.9 E421): one row on its network, opening to a row each; no plant made.
    if (net && netPlant && keepAs === "set" && !blank) {
      const n = net;
      const pl = netPlant;
      const tags = toMake.map((c) => c.tag);
      if (!editor.apply((p) => void copiesAsSet(p, p.networks!.find((x) => x.id === n.id)!, p.plant.find((x) => x.id === pl.id)!, tags))) return;
      editor.flash(`A set of ${tags.length} on ${n.name}: one row, opening to a row each`);
      onclose();
      return;
    }
    const ok = editor.apply((p) => {
      for (const s of madeHere) if (!(p.systems ?? []).includes(s)) addSystem(p, s);
      const r = blank
        ? duplicatePlant(p, rows.map((x) => x.id), made, 1, "blank")
        : duplicateAsTagged(p, rows.map((x) => x.id), toMake.map((c) => [c.tag, ...c.others.map((o) => (o.taken ? "" : o.tag))]));
      ids = r.plant.map((x) => x.id);
      untagged = r.untagged;
      // Each on its own (v0.9 E421): none of its original's addresses on the network (v0.9 E678).
      if (net && netPlant && !blank) copiesOnNetwork(p, p.networks!.find((x) => x.id === net.id)!, ids);
      if (blank) {
        if (into !== undefined) for (const id of ids) setPlantDesign(p, id, { system: into });
      } else
        // Each range's copies into its own *Put in* (v0.9 E365), as one undo: a copy k of the picked rows is made k-th.
        r.plant.forEach((x, i) => {
          const c = toMake[Math.floor(i / rows.length)];
          const to = c ? ranges[c.range]?.into : undefined;
          if (to !== undefined) setPlantDesign(p, x.id, { system: to });
        });
    });
    if (!ok) return;
    editor.designPick = { plant: ids };
    if (untagged) editor.flash(`${untagged} tag${untagged === 1 ? " was" : "s were"} taken, or couldn't follow the first's: left empty for you to type, or for Renumber`);
    onclose();
  }
  const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  /** The foot's line: *25 to make · 1 skipped, already in the project · 1 dropped*. */
  const footSaid = $derived(
    [
      setMode ? count(made, "tag") : `${made} to make${rows.length > 1 && made ? ` (${made * rows.length} plant)` : ""}`,
      skipped ? `${skipped} skipped, already in the project` : "",
      twice ? `${twice} skipped, listed above` : "",
      dropped ? `${dropped} dropped` : "",
    ]
      .filter(Boolean)
      .join(" · "),
  );
</script>

<Modal title={theSet ? `A set's tags: ${theSet.count} × ${setWhat(theSet)} on ${setNet?.name ?? ""}` : "Duplicate ×n"} store="design-duplicate-ranges" width={1320} {onclose}>
  <div class="dup" role="presentation" bind:this={dlg} onkeydown={boxKey}>
    {#if !rows.length && !setMode}
      <p class="hint pad">Pick one or more plant in the list first (Ctrl+click for a group).</p>
    {:else}
      <div class="left">
        {#if setMode}
          <p class="hint">
            Its tags from its first, <b>{joinParts(base)}</b>: a range changes some of its parts and counts one; several ranges for several runs. Every tag is listed, to edit, split or drop. A tag already in the project is marked and
            skipped.{#if !typedFits}
              Its ranges as typed, <b>{theSet?.pattern}</b>, don't split at its hyphens: they count on from its first here.{/if}
          </p>
        {:else}
          <p class="hint">
            Copies of <b>{rows.map(plantLabel).join(", ")}</b>, with {rows.length === 1 ? "its" : "their"} points. Copies aren't on any channel, and aren't drawn.{#if rows.length > 1}
              The others' tags take the same changes as the first's.{/if}
          </p>
        {/if}
        {#if base.length}
          <div class="k">Its tag</div>
          <div class="chips">
            {#each base as part, i (i)}
              {#if i}<span class="dash">-</span>{/if}
              <button class="chip" disabled={blank} title={isNum(part) ? "Count it, or change it" : "Change it"} onclick={() => clickPart(i)}>{part}</button>
            {/each}
            {#if !blank}<span class="hint">click a part to change or count it</span>{/if}
          </div>
        {:else}
          <p class="hint">{rows[0] ? plantLabel(rows[0]) : "It"} has no tag: its copies' tags are left blank, for Renumber.</p>
        {/if}
        {#if !setMode}<label class="tickline"><input type="checkbox" bind:checked={blank} disabled={!base.length} /> Leave their tags blank, for Renumber</label>{/if}
        {#if blank}
          <label class="copies">Copies <input type="number" min="1" max="200" bind:value={blankCopies} /></label>
        {:else}
          <div class="k">Ranges</div>
          {#each ranges as r, ri (ri)}
            <div class="range" class:open={ri === open} role="group" aria-label="Range {ri + 1}">
              <div class="rhead">
                <span class="chips">
                  {#each base as part, i (i)}
                    {#if i}<span class="dash">-</span>{/if}
                    {#if r.count?.at === i}
                      <button class="chip counts" title="It counts: {r.count.from} to {r.count.to}" onclick={() => clickPart(i, ri)}>{r.count.from === r.count.to ? r.count.from : `${r.count.from}–${r.count.to}`}</button>
                    {:else if r.changes[i] !== undefined && r.changes[i] !== part}
                      <button class="chip changed" title="Changed from {part}" onclick={() => clickPart(i, ri)}>{r.changes[i] || part}</button>
                    {:else}
                      <button class="chip" title={isNum(part) ? "Count it, or change it" : "Change it"} onclick={() => clickPart(i, ri)}>{part}</button>
                    {/if}
                  {/each}
                </span>
                <span class="n" title="Tags it gives">{countOf(ri)}</span>
                <button class="icon x" title="Remove this range" aria-label="Remove range {ri + 1}" onclick={() => removeRange(ri)}><Icon name="close" size={12} /></button>
              </div>
              <!-- Each range its own *Put in* (v0.9 E365): a new system made there, so two ranges can go into two. A set's
                   tags go in no system (v0.9 E671). -->
              {#if !setMode}
                <div class="putin">
                  <span class="hint">Put in</span>
                  <SystemPick systems={[...systems, ...madeHere]} value={r.into ?? rows[0]?.system ?? ""} onpick={(name) => (r.into = name)} onnew={(name) => ((r.newSystem = name), (r.into = name))} />
                </div>
              {/if}
              {#if ri === open}
                <div class="edits">
                  {#each Object.keys(r.changes).map(Number) as i (i)}
                    <div class="edit">
                      Change <b>{base[i]}</b> to
                      <input data-k="change-{i}" value={r.changes[i]} oninput={(e) => (r.changes[i] = tagTyping(e.currentTarget.value).replace(/-/g, ""))} />
                      {#if !r.count}<button class="link" title="Count it instead, from what it's changed to" onclick={() => countIt(i)}>count it</button>{/if}
                      <button class="icon" title="Put it back to {base[i]}" aria-label="Put {base[i]} back" onclick={() => delete r.changes[i]}><Icon name="close" size={12} /></button>
                    </div>
                  {/each}
                  {#if r.count}
                    <div class="edit">
                      Count <b>{base[r.count.at]}</b> from
                      <input data-k="from" class="short" onwheel={(e) => wheel(e, r, "from")} onchange={() => pad(r)} value={r.count.from} oninput={(e) => (r.count!.from = tagTyping(e.currentTarget.value).replace(/-/g, ""))} />
                      to <input data-k="to" class="short" onwheel={(e) => wheel(e, r, "to")} onchange={() => pad(r)} value={r.count.to} oninput={(e) => (r.count!.to = tagTyping(e.currentTarget.value).replace(/-/g, ""))} />
                      by <input data-k="by" class="short" type="number" min="1" value={r.count.by} oninput={(e) => (r.count!.by = Math.max(1, Math.floor(Number(e.currentTarget.value)) || 1))} />
                      <span class="hint">· {isNum(r.count.from) ? `keeps its width, ${r.count.from}, ${nextOf(r.count.from)}…` : "letters step as letters"}</span>
                      <button class="icon" title="Stop counting it" aria-label="Stop counting {base[r.count.at]}" onclick={() => (r.count = null)}><Icon name="close" size={12} /></button>
                    </div>
                  {/if}
                  {#if !r.count && !Object.keys(r.changes).length}<div class="hint">Click a part of its tag to change it, or a number to count it.</div>{/if}
                </div>
              {:else}
                <button class="said open-it" title="Edit this range" onclick={() => (open = ri)}>{said(r)}</button>
              {/if}
            </div>
          {/each}
          <div><button onclick={addRange} title="Another range, starting as this one">+ Range</button></div>
        {/if}
        {#if net && netPlant && !blank}
          <!-- On its network (v0.9 E421): how the copies are kept, their tags alone (v0.9 E678). -->
          <div class="k">On {net.name}{net.protocol ? ` · ${net.protocol}` : ""}</div>
          <div class="pt-chips" role="radiogroup" aria-label="How the copies are kept">
            <button class="pt-chip" class:on={keepAs === "each"} role="radio" aria-checked={keepAs === "each"} onclick={() => (keepAs = "each")} title="Each copy a plant of its own, on the network">Each on its own</button>
            <button class="pt-chip" class:on={keepAs === "set"} role="radio" aria-checked={keepAs === "set"} onclick={() => (keepAs = "set")} title="One row on its network, opening to a row each: no plant made for each">A set</button>
          </div>
        {/if}
        {#if blank}
          <div class="k">Put copies in</div>
          <SystemPick systems={[...systems, ...madeHere]} value={shownInto} onpick={(name) => (into = name)} onnew={(name) => ((newSystem = name), (into = name))} />
        {/if}
        {#if setMode}<p class="hint grow"></p>{:else}<p class="hint grow">Each copy's description is inferred from its tag where a pattern knows its shape; else it's the original's, with the copy's own tag where it says the original's. A tag already in the project is marked and skipped.</p>{/if}
      </div>
      <div class="right">
        <div class="thead">Tag</div>
        <div class="list">
          {#if blank}
            <div class="group">{count(made, "copy")}</div>
            <div class="rows" class:long={made > 12}>
              {#each Array.from({ length: made }, (_, k) => k) as k (k)}
                <div class="row"><span class="tag none">Copy {k + 1}</span><span class="note">left blank, for Renumber</span></div>
              {/each}
            </div>
          {:else}
            {#each ranges as r, ri (ri)}
              {@const mine = copies.filter((c) => c.range === ri)}
              <div class="group">{heading(r, ri)}</div>
              <div class="rows" class:long={mine.length > 12}>
                {#each mine as c (`${c.key}:${c.j}`)}
                  {#if c.state === "dropped"}
                    <button class="row dropped" title="Put it back" onclick={() => drop(c, false)}><span class="tag">{c.tag}</span><span class="note">dropped: not on site · click to put back</span></button>
                  {:else}
                  <div class="row {c.state}">
                    {#if isEditing(c) && editing}
                      <input
                        class="tagbox"
                        data-k="row"
                        value={editing.value}
                        oninput={(e) => editing && (editing.value = tagTyping(e.currentTarget.value))}
                        onkeydown={(e) => {
                          if (e.key === "Enter") saveEdit();
                          if (e.key === "Escape") (e.stopPropagation(), (editing = null));
                        }}
                        onblur={saveEdit}
                      />
                    {:else}
                      <span class="tag">{c.tag}</span>
                    {/if}
                    {#each c.others as o, k (k)}<span class="other" class:taken={o.taken} title={o.taken ? "Taken: left empty" : !o.tag ? "Can't follow the first's: left empty" : ""}>{o.tag || "—"}</span>{/each}
                    <span class="note">{c.state === "taken" ? "already in the project · skipped" : c.state === "listed" ? "listed above · skipped" : ""}</span>
                    {#if !isEditing(c)}
                      <span class="acts">
                        <button class="icon" title="Edit this copy's tag" aria-label="Edit {c.tag}" onclick={() => edit(c)}><Icon name="edit" size={14} /></button>
                        {#if c.state === "make" && letterHint(c)}<button class="icon" title={letterHint(c)} aria-label={letterHint(c)} onclick={() => letter(c)}><Icon name="duplicate" size={14} /></button>{/if}
                        {#if c.state === "make"}<button class="icon x" title="Drop it: not on site" aria-label="Drop {c.tag}" onclick={() => drop(c, true)}><Icon name="close" size={13} /></button>{/if}
                      </span>
                    {/if}
                  </div>
                  {/if}
                {/each}
              </div>
            {/each}
            {#if !ranges.length}<div class="hint pad">No ranges: <i>+ Range</i> adds one.</div>{/if}
          {/if}
        </div>
      </div>
    {/if}
  </div>
  {#if rows.length || setMode}
    <div class="foot">
      <span class="said">{footSaid}{#if tooMany}{" · "}<span class="warn">200 at most at once</span>{/if}</span>
      <button onclick={onclose}>Cancel</button>
      {#if setMode}
        <button class="primary" disabled={!made || tooMany} title={!made ? "No tags: every one is skipped or dropped" : ""} onclick={go}>Set its {made} tag{made === 1 ? "" : "s"}</button>
      {:else if net && netPlant && keepAs === "set" && !blank}
        <button class="primary" disabled={!made || tooMany} title={!made ? "Nothing to make: every copy is skipped or dropped" : ""} onclick={go}>Create a set of {made}</button>
      {:else}
        <button class="primary" disabled={!made || tooMany} title={!made ? "Nothing to make: every copy is skipped or dropped" : ""} onclick={go}>Create {made * rows.length} plant</button>
      {/if}
    </div>
  {/if}
</Modal>

<style>
  .putin {
    display: flex;
    gap: 8px;
    padding: 8px 10px 0;
  }
  /* Beside its first line of systems, however many there are. */
  .putin .hint {
    flex: none;
    line-height: 24px;
  }
  .dup {
    display: grid;
    grid-template-columns: minmax(420px, 40%) minmax(0, 1fr);
    gap: 18px;
    padding: 12px 16px;
    height: min(720px, calc(100vh - 200px));
    min-height: 0;
  }
  .left {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    overflow: auto;
  }
  .k {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);
    margin-top: 6px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .pad {
    padding: 10px 0;
  }
  .grow {
    margin-top: auto;
    padding-top: 10px;
  }
  .chips {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
  }
  .dash {
    color: var(--text-3);
  }
  .chip {
    font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid var(--line-strong);
    background: var(--button);
    color: var(--text);
  }
  .chip.changed {
    background: var(--warn-bg);
    color: var(--warn);
    border-color: color-mix(in srgb, var(--warn) 55%, transparent);
    font-weight: 600;
  }
  .chip.counts {
    background: var(--picked);
    color: var(--on-picked);
    border-color: var(--accent);
    font-weight: 600;
  }
  .tickline,
  .copies {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--text-2);
  }
  .copies input {
    width: 6em;
  }
  .range {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .range.open {
    border-color: var(--accent);
  }
  .rhead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    background: var(--raised);
    border-radius: 6px 6px 0 0;
  }
  .rhead .chips {
    flex: 1;
  }
  .rhead .n {
    font-size: 12px;
    color: var(--text-2);
  }
  .said {
    font-size: 12px;
    color: var(--text-2);
    padding: 6px 10px 8px;
  }
  .edits {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 10px 10px;
  }
  .edit {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--text-2);
    flex-wrap: wrap;
  }
  .edit input {
    width: 6em;
  }
  .edit input.short {
    width: 3.6em;
  }
  button.icon {
    border: none;
    background: none;
    padding: 3px;
    color: var(--text-2);
    border-radius: 3px;
  }
  button.icon:hover:not(:disabled) {
    background: var(--hover);
  }
  button.icon.x {
    color: var(--error);
  }
  .right {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
  }
  .thead {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);
    padding: 7px 10px;
    border-bottom: 1px solid var(--line);
  }
  .list {
    overflow: auto;
    min-height: 0;
    flex: 1;
  }
  .group {
    font-size: 12px;
    color: var(--text-2);
    padding: 6px 10px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
  }
  .rows {
    padding: 2px 0;
  }
  /* All of them, in two or three columns when long (v0.9 E314, F4). */
  .rows.long {
    columns: 3 260px;
    column-gap: 14px;
    column-rule: 1px solid var(--line);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 2px 10px;
    min-height: 24px;
    break-inside: avoid;
    font-size: 12px;
  }
  .row:hover {
    background: var(--hover);
  }
  .tag {
    font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
    color: var(--text);
    white-space: nowrap;
  }
  .tag.none {
    color: var(--text-3);
  }
  .other {
    font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
    color: var(--text-3);
    white-space: nowrap;
  }
  .other.taken {
    text-decoration: line-through;
  }
  .note {
    flex: 1;
    min-width: 0;
    color: var(--text-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .row.taken .tag,
  .row.listed .tag,
  .row.dropped .tag {
    color: var(--text-3);
    text-decoration: line-through;
  }
  button.row.dropped {
    width: 100%;
    border: none;
    border-radius: 0;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  button.row.dropped:hover {
    background: var(--hover);
  }
  button.said.open-it {
    display: block;
    width: 100%;
    border: none;
    border-radius: 0 0 6px 6px;
    background: none;
    text-align: left;
    cursor: pointer;
  }
  .acts {
    display: flex;
    gap: 1px;
    flex: none;
  }
  .tagbox {
    font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
    font-size: 12px;
    width: 15em;
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-top: 1px solid var(--line);
  }
  .foot .said {
    flex: 1;
    padding: 0;
  }
  .warn {
    color: var(--warn);
  }
  .primary {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
</style>
