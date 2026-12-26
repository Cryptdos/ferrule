<script lang="ts">
  import { Opened } from "../opened.svelte";
  import { confirmWiring } from "../../core/wiring";
  import { CHECK_GROUP_NAMES, findingKey, groupOf, type Finding } from "../../core/checks";
  import { countFindings, findingCounts } from "../checkcount";
  import type { Editor } from "../editor.svelte";
  import { saveSettings, settings } from "../settings.svelte";
  import Modal from "./Modal.svelte";
  import { onDestroy } from "svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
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
   * kinds as chips with counts that follow it (P2), one picked or all; its levels as before.
   */
  let q = $state("");
  let pickedKind = $state("");
  const matches = (f: Finding) => {
    const t = q.trim().toLowerCase();
    if (!t) return true;
    const sheet = /^(?:sheet\s*)?(\d+)$/.exec(t);
    if (sheet && sheetOf(f) === Number(sheet[1])) return true;
    return f.message.toLowerCase().includes(t);
  };
  const searched = $derived(all.filter(matches));
  const leveled = $derived(kind === "all" ? searched : searched.filter((f) => f.level === kind));
  /** Each kind's count, following the search and the level (P2). */
  const kindCounts = $derived(Object.fromEntries(CHECK_GROUP_NAMES.map((n) => [n, leveled.filter((f) => (f.group ?? groupOf(f)) === n).length])) as Record<string, number>);
  // A kind picked that empties goes back to all, as a level does.
  $effect(() => {
    if (pickedKind && !kindCounts[pickedKind]) pickedKind = "";
  });
  const findings = $derived(pickedKind ? leveled.filter((f) => (f.group ?? groupOf(f)) === pickedKind) : leveled);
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
   * under *New* isn't listed again in its group, though its group's count counts it; closing the window puts it there.
   */
  const sheetOf = (f: Finding) => {
    const n = f.pageId ? editor.project.pages.find((p) => p.id === f.pageId)?.number : undefined;
    return n ?? Number(/^Sheet (\d+)/.exec(f.message)?.[1] ?? 0);
  };
  const fresh = $derived(findings.filter((f) => editor.newFindings.has(findingKey(f))));
  const groups = $derived(
    CHECK_GROUP_NAMES.map((name) => {
      const every = findings
        .map((f, i) => ({ f, i }))
        .filter(({ f }) => (f.group ?? groupOf(f)) === name)
        .sort((a, b) => sheetOf(a.f) - sheetOf(b.f) || a.i - b.i)
        .map(({ f }) => f);
      return { name, every, list: every.filter((f) => !editor.newFindings.has(findingKey(f))) };
    }).filter((g) => g.every.length),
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
</script>

{#snippet row(f: Finding)}
      <li class={f.level}>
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
        onclick={() => {
          editor.open.expectations = true;
          onclose();
        }}>Show</button
      >
    {:else if f.devices}
      {@const key = f.devices}
      <button
        onclick={() => {
          editor.showDevice(key);
          onclose();
        }}>Show</button
      >
    {:else if f.strip}
      <!-- A strip on its rail (v0.9 E411): Show opens it in the Terminals window, where its blocks are. -->
      {@const s = f.strip}
      <button
        onclick={() => {
          editor.openStrips(s.page, s.rail, s.strip);
          onclose();
        }}>Show</button
      >
    {:else if f.design && (inDesign || !f.ids.length)}
      <!-- In Design (v0.8 E348), a finding about a plant or a point shows it there, whatever it picks on a sheet too. -->
      {@const d = f.design}
      <button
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
        }}>Show</button
      >
    {:else if f.ids.length && f.step}
      <!-- Steps through what it's about, one at a time, the window staying open (v0.7 E27). -->
      {@const at = (steps[f.message] ?? -1) + 1}
      <button
        onclick={() => {
          const i = at % f.ids.length;
          steps[f.message] = i;
          editor.goToAll([f.ids[i]!]);
        }}>{at === 0 ? "Show" : `Next (${(at % f.ids.length) + 1} of ${f.ids.length})`}</button
      >
    {:else if f.ids.length}
      <button
        onclick={() => {
          editor.goToAll(f.ids);
          onclose();
        }}>Show</button
      >
    {/if}
  </li>
{/snippet}

<!-- A window in every workbench (v0.9 E41, turning v0.8 E348's side bar in Design round), with the side bar's look:
     its levels as coloured chips with counts, Hide info. It opens where it was last, 960 px wide so a finding
     reads on a line or two (v0.9 E66), and is sized by its edges (E71). -->
<Modal title="Check" store="checks" width={960} {onclose}><div class="inline">{@render body()}</div></Modal>

{#snippet body()}
  <!-- Its search and its kinds as chips (v0.9 E416), over its levels. -->
  <div class="find">
    <input type="search" placeholder="Find a tag, words or a sheet…" bind:value={q} aria-label="Find a tag, words or a sheet" />
    {#if q.trim()}<span class="showing">{searched.length} of {all.length} found</span>{/if}
  </div>
  <div class="kinds" role="group" aria-label="Its kinds">
    <button class="kchip" class:on={!pickedKind} onclick={() => (pickedKind = "")}>All kinds</button>
    {#each CHECK_GROUP_NAMES as n (n)}
      <button class="kchip" class:on={pickedKind === n} disabled={!kindCounts[n]} onclick={() => (pickedKind = pickedKind === n ? "" : n)}>{n} <span class="kn">{kindCounts[n]}</span></button>
    {/each}
  </div>
  <div class="tabs counts" role="group" aria-label="Show">
    {#each KINDS as [k, name] (k)}
      {@const n = k === "all" ? all.length : counts[k]}
      <button class={k} class:active={kind === k} disabled={k !== "all" && (n === 0 || (k === "info" && settings.hideInfo))} title={k === "all" ? countFindings(all) : undefined} onclick={() => (kind = k)}>{name} <span class="n">{n}</span></button>
    {/each}
    {#if kind !== "all" || pickedKind || q.trim()}<span class="showing">Showing {findings.length} of {all.length}</span>{/if}
    <!-- *Expand all* at its head (v0.9 E469, P24). -->
    {#if groups.length}{@const ks = groups.map((g) => g.name)}<button class="small foldall" onclick={() => open.all(ks, !open.allFolded(ks))} title="Open every kind, or fold them all away">{open.allFolded(ks) ? "Expand all" : "Collapse all"}</button>{/if}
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
  {#if every.length === 0}<p class="summary">No problems found.</p>{:else if all.length === 0}<p class="summary">No errors or warnings.</p>{:else if !findings.length}<p class="summary">Nothing found for “{q.trim()}”{pickedKind ? ` in ${pickedKind}` : ""}.</p>{/if}
  {#if fresh.length}
    <h4 class="group new">New <span class="gn">{countsText(fresh)}</span></h4>
    <ul>
      {#each fresh as f, i (i)}{@render row(f)}{/each}
    </ul>
  {/if}
  {#each groups as g (g.name)}
    <h4 class="group">
      <button class="fold" aria-expanded={!open.folded(g.name)} onclick={() => open.toggle(g.name)}>{open.folded(g.name) ? "▸" : "▾"} {g.name} <span class="gn">· {countsText(g.every)}</span></button>
    </h4>
    {#if !open.folded(g.name) && g.list.length}
      <ul>
        {#each g.list as f, i (i)}{@render row(f)}{/each}
      </ul>
    {/if}
  {/each}
  <!-- Always there, so Check isn't taken for a design verification (v0.7 E32). -->
  <p class="limits">Check compares the drawing with itself and the devices picked. It doesn't verify the design, or the panel as built.</p>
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
  .kinds {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-bottom: 6px;
  }
  .kchip {
    border-radius: 12px;
    padding: 1px 9px;
    font-size: 12px;
  }
  .kchip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .kchip .kn {
    color: var(--text-3);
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
  .foldall {
    margin-left: auto;
    font-size: 12px;
    padding: 2px 8px;
  }
  .foldall + .hide {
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
