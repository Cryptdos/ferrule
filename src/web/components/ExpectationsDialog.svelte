<script lang="ts">
  import type { Condition, Expectation, PlantItem } from "../../core/model";
  import { plantLabel, setExpectation } from "../../core/ops";
  import { pointView } from "../../core/modules";
  import { channelSaid, isInputForm, pointName, things } from "../../core/points";
  import type { Editor } from "../editor.svelte";
  import ExpectationCard from "./ExpectationCard.svelte";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";

  /**
   * The project's expectations (controller.md §6): plain statements about how the drawing should behave, judged live in
   * Simulate as it is operated. Built to the Supplies window's model (v0.9 E60; the design review's P6, P7, P9): a list
   * at the left, *All*, then **by plant** and **by channel**, each with how many, and those about no one point *On the
   * drawing*; the picked group's page beside it, each expectation a titled card with its actions as icons (*Go to* where
   * it's set, its point's or channel's fly-out on *Expectations*), and *+ Should be … when …* and *+ Never …* the page's.
   */
  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  /** Its window, folded to its bar when it goes to a part on the drawing (v0.9 E527). */
  let win: { fold: () => void } | undefined = $state();

  const list = $derived(things(editor.project));
  const inputs = $derived(list.filter((t) => t.form && isInputForm(t.form)));

  /** What an expectation is about: a *should*'s input, a *never*'s first point; none where it names no point. */
  function subject(e: Expectation): { item: PlantItem; point: string; ref: string } | undefined {
    const refs = e.kind === "should" && e.point ? [e.point] : e.when.map((c) => c.ref);
    for (const ref of refs) {
      const r = /^plant:([^:]+):(.+)$/.exec(ref);
      const item = r ? editor.project.plant.find((p) => p.id === r[1]) : undefined;
      if (item && item.points?.some((q) => q.name === r![2])) return { item, point: r![2]!, ref };
    }
    return undefined;
  }
  type Subject = NonNullable<ReturnType<typeof subject>>;
  const pointOf = (s: Subject) => s.item.points!.find((q) => q.name === s.point)!;
  /** What its point is (v0.9 E139): a channel's by the plant's point on it, a plant's by its description. */
  const said = (s: Subject) => (s.item.module ? channelSaid(editor.project, s.item, pointOf(s)) : pointName(editor.project, s.item, pointOf(s)));
  /** Where its point is on the schematic (v0.9 E139): the view that shows it. */
  const drawnAt = (s: Subject) => pointView(editor.project, s.item, pointOf(s));
  type Group = { key: string; title: string; sub: string; channel: boolean; list: Expectation[] };
  const groups = $derived.by(() => {
    const by = new Map<string, Group>();
    for (const e of editor.project.expectations) {
      const s = subject(e);
      const channel = !!s?.item.module;
      const key = s ? (channel ? `c:${s.ref}` : `p:${s.item.id}`) : "drawing";
      const g = by.get(key) ?? {
        key,
        title: !s ? "On the drawing" : channel ? `${plantLabel(s.item)}:${s.point}` : plantLabel(s.item),
        sub: !s ? "about no one point" : channel ? (said(s) || "a channel") : s.item.description,
        channel,
        list: [],
      };
      g.list.push(e);
      by.set(key, g);
    }
    const all = [...by.values()].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
    return { plant: all.filter((g) => g.key.startsWith("p:")), channels: all.filter((g) => g.channel), drawing: all.filter((g) => g.key === "drawing") };
  });
  let pick = $state("");
  const picked = $derived([...groups.plant, ...groups.channels, ...groups.drawing].find((g) => g.key === pick));
  const shown = $derived(picked ? picked.list : editor.project.expectations);

  /** A new one starts on the picked group's point, where it has one, else the first there is. */
  function addShould() {
    const s = picked?.list[0] ? subject(picked.list[0]) : undefined;
    const point = (s && inputs.find((t) => t.ref === s.ref)) ?? inputs[0];
    const first = list.find((t) => !t.form);
    if (!point || !first) return;
    editor.apply((p) => setExpectation(p, { kind: "should", point: point.ref, when: [{ ref: first.ref, on: true }] }));
  }
  function addNever() {
    const s = picked?.list[0] ? subject(picked.list[0]) : undefined;
    const a = (s && list.find((t) => t.ref === s.ref)) ?? list[0];
    const b = list.find((t) => t.ref !== a?.ref);
    if (!a) return;
    const when: Condition[] = [{ ref: a.ref, on: true }, ...(b ? [{ ref: b.ref, on: true }] : [])];
    editor.apply((p) => setExpectation(p, { kind: "never", when, join: "and" }));
  }
  function goTo(e: Expectation) {
    const s = subject(e);
    if (s && editor.goToExpectations(s.ref)) onclose();
  }
</script>

{#snippet row(g: Group)}
  <button class="erow" class:picked={pick === g.key} onclick={() => (pick = g.key)}>
    <span class="ename"><strong>{g.title}</strong></span>
    <span class="n">{g.list.length}</span>
    <span class="esub">{g.sub}</span>
  </button>
{/snippet}

<Modal bind:this={win} title="Expectations" store="expectations" width={960} {onclose}>
  <div class="eview">
    <div class="elist">
      <button class="erow" class:picked={pick === ""} onclick={() => (pick = "")}>
        <span class="ename"><strong>All</strong></span><span class="n">{editor.project.expectations.length}</span><span class="esub">every expectation in the project</span>
      </button>
      <div class="ghead">By plant · {groups.plant.length}</div>
      {#each groups.plant as g (g.key)}{@render row(g)}{:else}<p class="hint pad">None on a plant's point.</p>{/each}
      <div class="ghead">By channel · {groups.channels.length}</div>
      {#each groups.channels as g (g.key)}{@render row(g)}{:else}<p class="hint pad">None on a channel: set one in a channel's fly-out in Controller.</p>{/each}
      {#if groups.drawing.length}
        <div class="ghead">Other · {groups.drawing.length}</div>
        {#each groups.drawing as g (g.key)}{@render row(g)}{/each}
      {/if}
    </div>
    <div class="epage">
      <div class="phead">
        <span class="tile"><Icon name="expectations" /></span>
        <div class="ptitle">
          <strong class="tag">{picked ? picked.title : "All"}</strong>
          <span class="sub">{shown.length} {shown.length === 1 ? "expectation" : "expectations"}{picked && !picked.key.startsWith("drawing") ? ` · ${picked.channel ? "a channel" : "a plant"}` : ""}</span>
        </div>
        <span class="grow"></span>
        <!-- The page's actions (v0.9 E60). -->
        <button onclick={addShould} disabled={!inputs.length} title={inputs.length ? "Should be … when …: for an input, a plant's or a controller's" : "No inputs yet: give a plant point an input form"}>+ Should be … when …</button>
        <button onclick={addNever} disabled={!list.length} title="Never …: can name anything">+ Never …</button>
      </div>
      <p class="hint">
        What the drawing should do, judged live in Simulate as you operate it. <strong>Should be … when …</strong> is for an input
        (a plant input, or a controller's): it turns green when it sees what's expected, red when it doesn't. <strong>Never …</strong>
        can name anything: two contactors of a changeover, a fan running while its damper is shut.
      </p>
      {#each shown as e (e.id)}
        {@const s = subject(e)}
        <div class="card">
          <div class="chead">
            <strong>{s ? (s.item.module ? `${plantLabel(s.item)}:${s.point}` : `${plantLabel(s.item)} ${s.point}`) : "On the drawing"}</strong>
            {#if s && said(s)}<span class="psaid">{said(s)}</span>{/if}
            <span class="dim">{e.kind === "should" ? "Should be … when" : "Never"}{e.interlock ? " · an interlock's" : ""}</span>
            <span class="grow"></span>
            {#if s}
              {@const at = drawnAt(s)}
              <button class="icon" disabled={!at} title={at ? `Go to it on the schematic, ${at.address}` : "Not drawn yet"} aria-label="Go to it on the schematic" onclick={() => at && (editor.goTo(at.el.id), win?.fold())}><Icon name="draft" size={14} /></button>
            {/if}
            {#if s}<button class="icon" title={s.item.module ? "Go to its channel in Controller, on Expectations" : "Go to its point in Equipment, on Expectations"} aria-label="Go to where it's set" onclick={() => goTo(e)}><Icon name={s.item.module ? "channel" : "points"} size={14} /></button>{/if}
          </div>
          <ExpectationCard {editor} {e} {list} {inputs} compact />
        </div>
      {:else}
        <p class="hint">None yet.</p>
      {/each}
    </div>
  </div>
</Modal>

<style>
  .psaid {
    font-size: 12px;
    color: var(--text-2);
  }
  .eview {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    gap: 12px;
    min-height: 360px;
    max-height: 70vh;
  }
  .elist,
  .epage {
    overflow: auto;
  }
  .elist {
    border-right: 1px solid var(--line);
    padding-right: 8px;
    background: color-mix(in srgb, var(--raised) 60%, var(--panel));
    border-radius: 6px;
  }
  .ghead {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-3);
    margin: 10px 6px 4px;
  }
  .erow {
    display: grid;
    grid-template-columns: 1fr auto;
    width: 100%;
    text-align: left;
    border: none;
    border-left: 3px solid transparent;
    border-radius: 4px;
    background: none;
    padding: 5px 8px;
  }
  .erow:hover {
    background: var(--hover);
  }
  .erow.picked {
    background: var(--picked);
    border-left-color: var(--accent);
  }
  .esub {
    grid-column: 1 / -1;
    font-size: 11px;
    color: var(--text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .n {
    font-size: 11px;
    color: var(--text-2);
  }
  .phead {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }
  .ptitle {
    display: flex;
    flex-direction: column;
  }
  .sub,
  .dim {
    font-size: 12px;
    color: var(--text-3);
  }
  .grow {
    flex: 1;
  }
  .tile {
    display: inline-flex;
    padding: 4px;
    border-radius: 6px;
    background: var(--raised);
  }
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 6px 8px;
    margin-bottom: 8px;
    background: var(--panel);
  }
  .chead {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
    font-size: 12px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0 0 8px;
  }
  .pad {
    padding: 0 8px;
  }
</style>
