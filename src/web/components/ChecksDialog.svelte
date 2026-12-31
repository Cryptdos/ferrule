<script lang="ts">
  import { Opened } from "../opened.svelte";
  import { confirmWiring } from "../../core/wiring";
  import { CHECK_GROUP_NAMES, findingKey, groupOf, type Finding } from "../../core/checks";
  import { countFindings, findingCounts } from "../checkcount";
  import type { Editor } from "../editor.svelte";
  import { saveSettings, settings } from "../settings.svelte";
  import Modal from "./Modal.svelte";
  import { onDestroy, tick } from "svelte";
  import FoldAllButton from "./FoldAllButton.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  /** Its window, folded to its bar when a finding's ↗ goes to it on the drawing (v0.9 E527). */
  let win: { fold: () => void } | undefined = $state();
  /** In Design (v0.9 E41: a window there as everywhere), a finding about a plant or a point shows it in Design's view. */
  const inDesign = $derived(editor.mode === "design");
  /**
   * In Design (v0.8 E348), Check is in the fly-out's place: *Show* on a Design finding picks the thing and opens its
   * fly-out (its set-up, on the step the finding is about), the finding over the view with *Back to Check*.
   */
  function showInDesign(f: Finding, plant: string, point?: string) {
    if (editor.project.plant.find((p) => p.id === plant)?.module) editor.designView = "controller";
    else editor.designView = "equipment";
    editor.designPick = { plant: [plant], ...(point ? { point } : {}) };
    if (!point) editor.setUpAsk = plant;
    editor.checkBack = { message: f.message, level: f.level };
    onclose();
  }

  /** Worked out by the editor a moment after an edit (v0.6 E31). */
  const every = $derived(editor.findings);
  const counts = $derived(findingCounts(every));
  /** *Hide info* (v0.8 E49), remembered as a setting: All is then the errors and warnings, and Info keeps its number. */
  const all = $derived(settings.hideInfo ? every.filter((f) => f.level !== "info") : every);
  /** The row of counts is the filter: one kind at a time, or all. It starts on All each time the window opens. */
  let kind: "all" | "error" | "warning" | "info" = $state("all");
  // A kind that empties (its last finding fixed) goes back to All.
  $effect(() => {
    if (kind !== "all" && (counts[kind] === 0 || (kind === "info" && settings.hideInfo))) kind = "all";
  });
  /**
   * Its search (v0.9 E416, N11, ruled 23 Dec 2026 18:05): a tag, words or a sheet (*R1-*, *no device*, *sheet 4*); its
   * levels as before. Its kinds, once chips (E416), are a list at its left (v0.9 E463), by kind or by sheet.
   */
  let q = $state("");
  const matches = (f: Finding) => {
    const t = q.trim().toLowerCase();
    if (!t) return true;
    const sheet = /^(?:sheet\s*)?(\d+)$/.exec(t);
    if (sheet && sheetOf(f) === Number(sheet[1])) return true;
    return f.message.toLowerCase().includes(t);
  };
  const searched = $derived(all.filter(matches));
  const leveled = $derived(kind === "all" ? searched : searched.filter((f) => f.level === kind));
  /**
   * The list at its left (v0.9 E463, ruled 16:59, on mock-up 10: *by sheet, good idea*), as the Table's: *By kind* or *By
   * sheet*, each with its count, following the search and the level (P2); a pick there shows its findings alone, *All*
   * every kind or sheet under its heading.
   */
  let by: "kind" | "sheet" = $state("kind");
  let only = $state("");
  const kindOf = (f: Finding) => f.group ?? groupOf(f);
  const sheetKey = (f: Finding) => `sheet:${sheetOf(f)}`;
  const keyOf = (f: Finding) => (by === "kind" ? kindOf(f) : sheetKey(f));
  const side = $derived.by((): { key: string; name: string; n: number; num?: number; title?: string }[] => {
    if (by === "kind") return CHECK_GROUP_NAMES.map((n) => ({ key: n, name: n, n: leveled.filter((f) => kindOf(f) === n).length }));
    // Each sheet with something found on it, in sheet order; what's about no one sheet last. Its number and its name
    // apart (v0.9 E520), as the sheets' list has them.
    const nums = [...new Set(leveled.map(sheetOf))].sort((a, b) => (a || Infinity) - (b || Infinity));
    return nums.map((n) => {
      const pg = editor.project.pages.find((p) => p.number === n);
      return { key: `sheet:${n}`, name: n ? `${n}${pg?.title ? ` ${pg.title}` : ""}` : "No one sheet", n: leveled.filter((f) => sheetOf(f) === n).length, ...(n ? { num: n, title: pg?.title ?? "" } : {}) };
    });
  });
  // A pick that empties, or isn't in the list any more, goes back to All, as a level does.
  $effect(() => {
    if (only && !side.some((x) => x.key === only && x.n > 0)) only = "";
  });
  const findings = $derived(only ? leveled.filter((f) => keyOf(f) === only) : leveled);
  const KINDS = [
    ["all", "All"],
    ["error", "Errors"],
    ["warning", "Warnings"],
    ["info", "Info"],
  ] as const;
  /** Where each stepping finding's Show has got to (v0.7 E27). */
  let steps: Record<string, number> = $state({});
  /**
   * Sorted (v0.8 E212, E242): what's been found since the window was last open at the top, under *New*; below it, by
   * kind in seven groups, each headed with its counts and folding away; within a group, in sheet order. A finding
   * under *New* isn't listed again in its group, nor counted there (30 Dec 2026, 11:54: its count had you looking for one
   * more under it), and a group with nothing else has no heading; closing the window puts it there.
   */
  const sheetOf = (f: Finding) => {
    const n = f.pageId ? editor.project.pages.find((p) => p.id === f.pageId)?.number : undefined;
    return n ?? Number(/^Sheet (\d+)/.exec(f.message)?.[1] ?? 0);
  };
  const fresh = $derived(findings.filter((f) => editor.newFindings.has(findingKey(f))));
  /** In sheet order, as they're found. */
  const inOrder = (list: Finding[]) => list.map((f, i) => ({ f, i })).sort((a, b) => sheetOf(a.f) - sheetOf(b.f) || a.i - b.i).map(({ f }) => f);
  /**
   * Severity first (v0.9 E518, as drafted: they were by kind or by sheet): under *New*, the headings *Errors*, *Warnings*
   * and *Info*, each folding with its count; under each, by kind or by sheet as the left list says, each named, each in
   * sheet order. One picked in the left list: its findings alone under their levels, with no names under them.
   */
  const LEVELS = [
    ["error", "Errors"],
    ["warning", "Warnings"],
    ["info", "Info"],
  ] as const;
  const levels = $derived(
    LEVELS.map(([level, name]) => {
      const every = inOrder(findings.filter((f) => f.level === level));
      const listed = every.filter((f) => !editor.newFindings.has(findingKey(f)));
      const subs = only
        ? [{ key: "", name: "", list: listed }]
        : side.map((x) => ({ key: x.key, name: by === "kind" ? x.name : x.name === "No one sheet" ? x.name : `Sheet ${x.name}`, list: listed.filter((f) => keyOf(f) === x.key) })).filter((x) => x.list.length);
      return { key: `level:${level}`, level, name, listed, subs };
    }).filter((l) => l.listed.length),
  );
  // Closing the window is the acknowledgement (v0.8 E242): what was under *New* goes to its groups.
  onDestroy(() => editor.checksClosed());
  const countsText = (list: Finding[]) => {
    const n = (l: Finding["level"]) => list.filter((f) => f.level === l).length;
    const say = (k: number, one: string, many: string) => (k ? `${k} ${k === 1 ? one : many}` : "");
    return [say(n("error"), "error", "errors"), say(n("warning"), "warning", "warnings"), say(n("info"), "info", "info")].filter(Boolean).join(", ");
  };
  /** Its kinds opened (v0.9 E469, P24): every one folded as the window opens, its counts showing. */
  const open = new Opened();
  /**
   * A finding asked for from Properties' ↗ (v0.9 E495): everything shown, its heading opened, it lit and scrolled to;
   * taken once, so the window then works as ever.
   */
  let focus = $state("");
  $effect(() => {
    const k = editor.checkFocus;
    if (!k) return;
    const f = every.find((x) => findingKey(x) === k);
    editor.checkFocus = null;
    if (!f) return;
    q = "";
    kind = "all";
    only = "";
    if (f.level === "info" && settings.hideInfo) return;
    open.open(`level:${f.level}`);
    focus = k;
    void tick().then(() => document.querySelector(".ck li.focus")?.scrollIntoView({ block: "center" }));
  });
</script>

<!-- Each finding's *Show* is the grid's ↗ (v0.9 E519, as drafted: a button with its word), its hover *Show it*. -->
{#snippet row(f: Finding)}
      <li class={f.level} class:focus={focus === findingKey(f)}>
    <span class="lvl">{f.level}</span>
    <span class="msg">{f.message}</span>
    {#if f.confirm}
      {@const c = f.confirm}
      <button title="You've checked the drawing: it's wired. Kept until the wiring at either end changes" onclick={() => editor.apply((p) => confirmWiring(p, c.plant, c.point))}>Confirm by hand</button>
    {/if}
    {#if f.suggest}
      <!-- Points with no channel yet, one line (v0.9 E298): Suggest asks how first, then places them. -->
      <button
        title="Propose a channel for each: it asks the systems' order, the order within each and how the modules fill, and shows what it'll do first"
        onclick={() => {
          editor.mode = "design";
          editor.designView = "controller";
          editor.open.designSuggest = true;
          onclose();
        }}>Suggest…</button
      >
    {/if}
    {#if f.unconfirm}
      {@const c = f.unconfirm}
      <button title="Take the confirmation off: the point is to review again" onclick={() => editor.apply((p) => confirmWiring(p, c.plant, c.point, false))}>Back to review</button>
    {/if}
    {#if f.expectation}
      <!-- An expectation it's about (v0.6 E19): Show opens the Expectations window. -->
      <button
        class="go"
        title="Show it"
        aria-label="Show it"
        onclick={() => {
          editor.expectationPick = f.expectation!;
          editor.open.expectations = true;
          onclose();
        }}>↗</button
      >
    {:else if f.devices}
      {@const key = f.devices}
      <button
        class="go"
        title="Show it"
        aria-label="Show it"
        onclick={() => {
          editor.showDevice(key);
          onclose();
        }}>↗</button
      >
    {:else if f.strip}
      <!-- A strip on its rail (v0.9 E411): Show opens it in the Terminals window, where its blocks are. -->
      {@const s = f.strip}
      <button
        class="go"
        title="Show it"
        aria-label="Show it"
        onclick={() => {
          editor.openStrips(s.page, s.rail, s.strip);
          onclose();
        }}>↗</button
      >
    {:else if f.design && ((inDesign && !f.onSheet) || !f.ids.length)}
      <!-- In Design (v0.8 E348), a finding about a plant or a point shows it there, whatever it picks on a sheet too. -->
      {@const d = f.design}
      <button
        class="go"
        title="Show it"
        aria-label="Show it"
        onclick={() => {
          if (inDesign) return showInDesign(f, d.plant, d.point);
          editor.mode = "design";
          // A module's finding opens Controller with it picked, as *Go to module* does (v0.8 E349).
          if (editor.project.plant.find((p) => p.id === d.plant)?.module) editor.designView = "controller";
          else {
            editor.designView = "equipment";
            editor.equipList = "plant";
          }
          editor.designPick = { plant: [d.plant], ...(d.point ? { point: d.point } : {}) };
          onclose();
        }}>↗</button
      >
    {:else if f.ids.length && f.step}
      <!-- Steps through what it's about, one at a time (v0.7 E27), *1 of 3* beside its ↗ (v0.9 E519). -->
      {@const at = (steps[f.message] ?? -1) + 1}
      <button
        class="go"
        title="Show it: {(at % f.ids.length) + 1} of {f.ids.length}"
        aria-label="Show it: {(at % f.ids.length) + 1} of {f.ids.length}"
        onclick={() => {
          const i = at % f.ids.length;
          steps[f.message] = i;
          editor.goToAll([f.ids[i]!]);
          win?.fold();
        }}>↗</button
      ><span class="of">{(at % f.ids.length) + 1} of {f.ids.length}</span>
    {:else if f.ids.length}
      <button
        class="go"
        title="Show it"
        aria-label="Show it"
        onclick={() => {
          editor.goToAll(f.ids);
          // Folded to its bar, not closed, so what it's gone to is seen and the list comes back as it was (v0.9 E527).
          win?.fold();
        }}>↗</button
      >
    {/if}
  </li>
{/snippet}

<!-- A window in every workbench (v0.9 E41, turning v0.8 E348's side bar in Design round), with the side bar's look:
     its levels as coloured chips with counts, Hide info. It opens where it was last, 960 px wide so a finding
     reads on a line or two (v0.9 E66), 85% of the screen tall, its findings scrolling inside it (v0.9 E517: it was as
     tall as its findings), and is sized by its edges (E71), then as dragged. -->
<Modal bind:this={win} title="Check" store="checks" width={960} vh={85} {onclose}><div class="inline">{@render body()}</div></Modal>

{#snippet body()}
  <div class="ck">
    <!-- The list at its left (v0.9 E463), as the Table's: by kind or by sheet, each with its count; All shows them all. -->
    <div class="side">
      <div class="pt-chips by" role="radiogroup" aria-label="List by">
        <button class="pt-chip" class:on={by === "kind"} role="radio" aria-checked={by === "kind"} onclick={() => ((by = "kind"), (only = ""))}>By kind</button>
        <button class="pt-chip" class:on={by === "sheet"} role="radio" aria-checked={by === "sheet"} onclick={() => ((by = "sheet"), (only = ""))}>By sheet</button>
      </div>
      <div class="slist">
        <button class="srow" class:picked={!only} onclick={() => (only = "")}><span class="name">All</span><span class="n">{leveled.length}</span></button>
        {#each side as x (x.key)}
          <!-- A sheet's number faint and fixed width, its name after it (v0.9 E520: *4 Numbers* read as one). -->
          <button class="srow" class:picked={only === x.key} class:none={!x.n} disabled={!x.n} onclick={() => (only = x.key)} title={x.name}>{#if by === "sheet"}<span class="snum">{x.num ?? ""}</span>{/if}<span class="name">{x.num ? x.title : x.name}</span><span class="n">{x.n}</span></button>
        {/each}
      </div>
    </div>
    <div class="main">
      <!-- Its search, over its levels (v0.9 E416). -->
      <div class="find">
        <input type="search" placeholder="Find a tag, words or a sheet…" bind:value={q} aria-label="Find a tag, words or a sheet" />
        {#if q.trim()}<span class="showing">{searched.length} of {all.length} found</span>{/if}
      </div>
      <div class="tabs counts" role="group" aria-label="Show">
        {#each KINDS as [k, name] (k)}
          {@const n = k === "all" ? all.length : counts[k]}
          <button class={k} class:active={kind === k} disabled={k !== "all" && (n === 0 || (k === "info" && settings.hideInfo))} title={k === "all" ? countFindings(all) : undefined} onclick={() => (kind = k)}>{name} <span class="n">{n}</span></button>
        {/each}
        {#if kind !== "all" || only || q.trim()}<span class="showing">Showing {findings.length} of {all.length}</span>{/if}
        <!-- *Expand all* at its head (v0.9 E469, P24). -->
        {#if levels.length}{@const ks = levels.map((g) => g.key)}<FoldAllButton expands={open.allFolded(ks)} onclick={() => open.all(ks, !open.allFolded(ks))} />{/if}
        <label class="hide"
          ><input
            type="checkbox"
            checked={settings.hideInfo}
            onchange={(e) => {
              settings.hideInfo = e.currentTarget.checked;
              saveSettings();
            }}
          /> Hide info</label
        >
      </div>
      {#if every.length === 0}<p class="summary">No problems found.</p>{:else if all.length === 0}<p class="summary">No errors or warnings.</p>{:else if !findings.length}<p class="summary">Nothing found for “{q.trim()}”{only ? ` in ${side.find((x) => x.key === only)?.name ?? ""}` : ""}.</p>{/if}
      {#if fresh.length}
        <h4 class="group new">New <span class="gn">{countsText(fresh)}</span></h4>
        <ul>
          {#each fresh as f, i (i)}{@render row(f)}{/each}
        </ul>
      {/if}
      <!-- Severity first (v0.9 E518): Errors, Warnings and Info, each by kind or by sheet within it. -->
      {#each levels as l (l.key)}
        <h4 class="group {l.level}">
          <button class="fold" aria-expanded={!open.folded(l.key)} onclick={() => open.toggle(l.key)}>{open.folded(l.key) ? "▸" : "▾"} {l.name} <span class="gn">· {l.listed.length}</span></button>
        </h4>
        {#if !open.folded(l.key)}
          {#each l.subs as sub (sub.key)}
            {#if sub.name}<h5 class="sub">{sub.name} <span class="gn">{sub.list.length}</span></h5>{/if}
            <ul>
              {#each sub.list as f, i (i)}{@render row(f)}{/each}
            </ul>
          {/each}
        {/if}
      {/each}
      <!-- Always there, so Check isn't taken for a design verification (v0.7 E32). -->
      <p class="limits">Check compares the drawing with itself and the devices picked. It doesn't verify the design, or the panel as built.</p>
    </div>
  </div>
{/snippet}

<style>
  /* Its search and its kinds' chips (v0.9 E416). */
  .find {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }
  .find input {
    flex: 1;
  }
  /* The list at its left and the findings beside it (v0.9 E463), as the Table's side list. */
  .ck {
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    gap: 0 14px;
    min-height: 0;
  }
  .side {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--line);
    padding-right: 10px;
  }
  .by {
    padding: 0 0 8px;
  }
  .by .pt-chip {
    padding: 1px 10px;
    font-size: 12px;
  }
  .slist {
    overflow: auto;
    min-height: 0;
  }
  .srow {
    display: flex;
    align-items: baseline;
    gap: 6px;
    width: 100%;
    padding: 5px 8px;
    border: none;
    border-radius: 0;
    background: none;
    text-align: left;
    font-size: 13px;
  }
  .srow:hover:not(:disabled) {
    background: var(--hover);
  }
  .srow.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .srow.none {
    color: var(--text-3);
  }
  .srow .snum {
    flex: none;
    min-width: 1.5em;
    text-align: right;
    color: var(--text-3);
    font-variant-numeric: tabular-nums;
  }
  .srow .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .srow .n {
    color: var(--text-3);
    font-size: 12px;
  }
  .main {
    min-width: 0;
  }
  /* Opened tall (v0.9 E517): the window's height its own, the findings scrolling inside it, its side list too. */
  .inline {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
  }
  .inline .ck {
    flex: 1 1 auto;
    min-height: 0;
  }
  .inline .main {
    overflow: auto;
    min-height: 0;
  }
  /* In the fly-out's place (v0.8 E348): the levels as chips, Errors tinted red and Warnings amber; each finding's level a pill. */
  .inline .counts {
    flex-wrap: wrap;
  }
  .inline .counts button {
    border-radius: 14px;
    padding: 2px 10px;
  }
  .inline .counts button.error {
    background: var(--error-bg);
    color: var(--error);
  }
  .inline .counts button.warning {
    background: var(--warn-bg);
    color: var(--warn);
  }
  .inline li {
    align-items: flex-start;
  }
  .inline .lvl {
    width: auto;
    flex: none;
    border-radius: 9px;
    padding: 0 7px;
    background: var(--raised);
    text-transform: none;
  }
  .inline .error .lvl {
    background: var(--error-bg);
  }
  .inline .warning .lvl {
    background: var(--warn-bg);
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 4px 0;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .msg {
    flex: 1;
  }
  /* Its ↗ (v0.9 E519), as the grid's rows have it: the accent's arrow, no box; *1 of 3* beside one that steps. */
  li .go {
    border: none;
    background: none;
    padding: 0 6px;
    color: var(--accent);
    font-size: 14px;
    cursor: pointer;
  }
  li .go:hover {
    color: var(--text);
  }
  .of {
    font-size: 11px;
    color: var(--text-3);
    white-space: nowrap;
  }
  /* The finding asked for from Properties' ↗ (v0.9 E495), lit. */
  li.focus {
    background: var(--picked);
    outline: 1px solid var(--accent);
  }
  .lvl {
    font-size: 11px;
    text-transform: uppercase;
    width: 64px;
    color: var(--text-3);
  }
  .error .lvl {
    color: var(--error);
    font-weight: 600;
  }
  .warning .lvl {
    color: var(--warn);
  }
  .summary {
    margin: 0 0 8px;
  }
  /* Check's groups (v0.8 E212). */
  .group {
    margin: 10px 0 2px;
    font-size: 13px;
  }
  .group.new {
    color: var(--accent);
  }
  /* A level's heading in its colour (v0.9 E518), as its chip is; under it each kind or sheet named, quieter. */
  .group.error .fold {
    color: var(--error);
  }
  .group.warning .fold {
    color: var(--warn);
  }
  .sub {
    margin: 6px 0 2px 14px;
    font-size: 12px;
    font-weight: 600;
    color: var(--text-2);
  }
  .fold {
    border: none;
    background: none;
    padding: 2px 0;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .gn {
    font-weight: 400;
    color: var(--text-3);
  }
  .counts {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
  }
  .counts button {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }
  .counts button.active {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--accent);
  }
  .counts .n {
    font-weight: 600;
  }
  .counts .error .n {
    color: var(--error);
  }
  .counts .warning .n {
    color: var(--warn);
  }
  .counts button:disabled .n {
    color: inherit;
  }
  /* The fold button of Expand all at the head's right (v0.9 E583), *Hide info* after it. */
  .counts :global(.foldall) {
    margin-left: auto;
  }
  .counts :global(.foldall + .hide) {
    margin-left: 8px;
  }
  .hide {
    margin-left: auto;
    font-size: 12px;
    display: inline-flex;
    gap: 4px;
    align-items: center;
  }
  .showing {
    font-size: 12px;
    color: var(--text-3);
  }
  .limits {
    margin: 10px 0 0;
    color: var(--error);
    font-size: 12px;
  }
</style>
