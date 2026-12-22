<script lang="ts">
  /**
   * Suggest… (design-v0.4 §4; asks how first since v0.9 E298, as it does a lot of work at once): the systems' order, a
   * column to drag; the order within each system; how the modules fill, each system kept together on one module where
   * it fits or the modules filled in order, each module's spare (E317) left either way; and a preview of each point and
   * the channel it'll get, worked out again as the answers change. A line can be unticked, or given another channel.
   * *Apply* places what's ticked, as one undo, and keeps the answers in the project: the next *Suggest* goes the same
   * way, and only places points that have no channel. Nothing is placed until then, and it never runs by itself.
   */
  import { untrack } from "svelte";
  import { PANEL_GROUP, SUGGEST_FILL, SUGGEST_WITHIN, acceptSuggestion, channelRefuses, pointType, spareWanted, suggestAllocation, suggestAnswersOf, suggestGroups, takenTypes, type Proposed } from "../../core/design";
  import type { SuggestAnswers } from "../../core/model";
  import { plantLabel } from "../../core/ops";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";
  import TypeBadge from "./TypeBadge.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  /** The answers, as kept from the last *Apply* (or tag order to start). */
  let answers: SuggestAnswers = $state(untrack(() => suggestAnswersOf(editor.project)));
  /** The proposal for the answers as they are: worked out again when one changes, the lines' own changes with it. */
  let lines: (Proposed & { keep: boolean })[] = $state([]);
  $effect(() => {
    const a = $state.snapshot(answers) as SuggestAnswers;
    untrack(() => (lines = suggestAllocation(editor.project, a).map((l) => ({ ...l, keep: !!l.channel }))));
  });

  const key = (m: string, c: string) => `${m}\u0000${c}`;
  const plantOf = (id: string) => editor.project.plant.find((p) => p.id === id);
  const pointOf = (l: Proposed) => plantOf(l.plant)?.points?.find((q) => q.name === l.point);
  const moduleTag = (id: string) => {
    const m = plantOf(id);
    return m ? plantLabel(m) : "?";
  };
  /** How many points each system has to place, for the order's column. */
  const toPlace = $derived(new Map(suggestGroups(editor.project, answers).map((g) => [g.key, g.points.length])));
  const systemName = (n: string) => (n === PANEL_GROUP ? "Panel" : n || "No system");
  const wanted = $derived(spareWanted(editor.project));

  /** Channels a line could have: of its type, not on a point already, and not proposed for another line. */
  function options(l: Proposed): { module: string; point: string; label: string }[] {
    const pt = pointOf(l);
    const t = pt && pointType(pt.form);
    if (!t) return [];
    const busy = new Set<string>();
    for (const it of editor.project.plant) for (const p of it.points ?? []) if (p.channel) busy.add(key(p.channel.module, p.channel.point));
    for (const o of lines) if (o !== l && o.keep && o.channel) busy.add(key(o.channel.module, o.channel.point));
    const out: { module: string; point: string; label: string }[] = [];
    for (const c of editor.project.controllers ?? [])
      for (const s of c.slots) {
        const m = s.module ? plantOf(s.module) : undefined;
        if (!m?.module) continue;
        for (const ch of m.points ?? []) if (takenTypes(editor.project, m, ch).includes(t) && !channelRefuses(editor.project, m, ch, pt) && !busy.has(key(m.id, ch.name))) out.push({ module: m.id, point: ch.name, label: `${plantLabel(m)} ${ch.name}` });
      }
    return out;
  }

  const kept = $derived(lines.filter((l) => l.keep && l.channel).length);
  const none = $derived(lines.filter((l) => !l.channel).length);

  // The systems' order, dragged in its column.
  let dragging: number | null = $state(null);
  let over: number | null = $state(null);
  function dropAt(to: number) {
    const from = dragging;
    dragging = over = null;
    if (from === null || from === to) return;
    const list = [...answers.systems];
    const [n] = list.splice(from, 1);
    list.splice(to > from ? to - 1 : to, 0, n!);
    answers = { ...answers, systems: list };
  }

  function apply() {
    const take = lines.filter((l) => l.keep && l.channel).map(({ keep: _k, ...l }) => $state.snapshot(l) as Proposed);
    const a = $state.snapshot(answers) as SuggestAnswers;
    let n = 0;
    if (editor.apply((p) => (n = acceptSuggestion(p, take, a)))) {
      editor.flash(`${n} point${n === 1 ? "" : "s"} placed from the suggestion. Undo puts them all back.`);
      onclose();
    }
  }
</script>

<Modal title="Suggest" store="design-suggest-asks" width={1060} {onclose}>
  <div class="body">
    <div class="asks">
      <section>
        <h4><span class="no">1</span> System order</h4>
        <p class="hint">Drag them into the order they're placed in: safety systems first, north before south.</p>
        <ol class="systems" role="list">
          {#each answers.systems as n, i (n)}
            <li
              class:over={over === i && dragging !== null && dragging !== i}
              class:idle={!toPlace.get(n)}
              draggable="true"
              ondragstart={(e) => {
                dragging = i;
                e.dataTransfer?.setData("text/plain", n);
              }}
              ondragend={() => (dragging = over = null)}
              ondragover={(e) => {
                e.preventDefault();
                over = i;
              }}
              ondrop={(e) => {
                e.preventDefault();
                dropAt(i);
              }}
              title="Drag to move it"
            >
              <span class="grip" aria-hidden="true">⠿</span>
              <span class="name">{systemName(n)}</span>
              <span class="n">{toPlace.get(n) ?? 0}</span>
            </li>
          {/each}
          <li class="end" class:over={over === answers.systems.length && dragging !== null} ondragover={(e) => (e.preventDefault(), (over = answers.systems.length))} ondrop={(e) => (e.preventDefault(), dropAt(answers.systems.length))}></li>
        </ol>
      </section>
      <section>
        <h4><span class="no">2</span> Order within each system</h4>
        <div class="chips">
          {#each SUGGEST_WITHIN as w (w.key)}
            <button class="chip" class:on={answers.within === w.key} onclick={() => (answers = { ...answers, within: w.key })}>{w.label}</button>
          {/each}
        </div>
        <p class="hint">Numbers as numbers: 08A, 08B, 09, 10.</p>
      </section>
      <section>
        <h4><span class="no">3</span> How the modules fill</h4>
        <div class="chips">
          {#each SUGGEST_FILL as f (f.key)}
            <button class="chip" class:on={answers.fill === f.key} title={f.hint} onclick={() => (answers = { ...answers, fill: f.key })}>{f.label}</button>
          {/each}
        </div>
        <p class="hint">
          {SUGGEST_FILL.find((f) => f.key === answers.fill)?.hint}.
          {wanted ? `Either way each module leaves ${wanted} % of its channels spare (Spare IO wanted).` : "Spare IO wanted, on the controller's page, would leave some of each module spare."}
        </p>
      </section>
    </div>
    <section class="preview">
      <h4><span class="no">4</span> Preview <span class="hint">· {kept} to place{none ? ` · ${none} with no room` : ""}</span></h4>
      {#if !lines.length}
        <p>Every point that goes to a channel has one already.</p>
      {:else}
        <div class="lines">
          {#each lines as l (l.plant + "\u0000" + l.point)}
            {@const pt = pointOf(l)}
            {@const t = pt && pointType(pt.form)}
            <div class="line" class:off={!l.keep}>
              <input type="checkbox" bind:checked={l.keep} disabled={!l.channel} aria-label="Place this one" />
              <strong>{plantLabel(plantOf(l.plant)!)}</strong>
              <span>{l.point}</span>
              {#if t}<TypeBadge type={t} />{/if}
              <span class="arrow">→</span>
              {#if l.channel}
                <select
                  value={key(l.channel.module, l.channel.point)}
                  onchange={(e) => {
                    const [module, point] = e.currentTarget.value.split("\u0000");
                    l.channel = { module: module!, point: point! };
                    l.keep = true;
                  }}
                  aria-label="Channel"
                >
                  <option value={key(l.channel.module, l.channel.point)}>{moduleTag(l.channel.module)} {l.channel.point}</option>
                  {#each options(l).filter((o) => !(o.module === l.channel!.module && o.point === l.channel!.point)) as o (key(o.module, o.point))}<option value={key(o.module, o.point)}>{o.label}</option>{/each}
                </select>
              {:else}
                <span class="none">no free channel of its type{wanted ? ", its spare left" : ""}</span>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </section>
  </div>
  <div class="foot">
    <span class="hint">Nothing is placed until you apply; it's one undo, and these answers are kept for the next.</span>
    <span class="grow"></span>
    <button onclick={onclose}>Cancel</button>
    <button class="primary" disabled={!kept} onclick={apply}>Apply</button>
  </div>
</Modal>

<style>
  .body {
    display: grid;
    grid-template-columns: 340px minmax(0, 1fr);
    gap: 18px;
    padding: 12px 16px;
    height: min(620px, calc(100vh - 200px));
    min-height: 0;
  }
  .asks {
    display: flex;
    flex-direction: column;
    gap: 14px;
    overflow: auto;
    min-height: 0;
  }
  section {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
  }
  h4 {
    margin: 0;
    font-size: 13px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .no {
    display: inline-grid;
    place-items: center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--picked);
    color: var(--accent);
    font-size: 11px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
    font-weight: normal;
  }
  .systems {
    list-style: none;
    margin: 0;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 5px;
  }
  .systems li {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 5px 8px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    cursor: grab;
    background: var(--panel);
  }
  .systems li.idle .name {
    color: var(--text-3);
  }
  .systems li.over {
    box-shadow: inset 0 2px 0 var(--accent);
  }
  .systems li.end {
    padding: 0;
    height: 8px;
    border-bottom: none;
    cursor: default;
  }
  .grip {
    color: var(--text-3);
  }
  .name {
    flex: 1;
  }
  .n {
    font-size: 12px;
    color: var(--text-2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .preview {
    min-height: 0;
  }
  .lines {
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 4px;
    min-height: 0;
    flex: 1;
  }
  .line {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 3px 8px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .line.off {
    opacity: 0.5;
  }
  .arrow {
    color: var(--text-3);
  }
  .none {
    color: var(--warn);
    font-size: 12px;
  }
  .foot {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-top: 1px solid var(--line);
  }
  .grow {
    flex: 1;
  }
  .primary {
    background: var(--fill);
    border-color: var(--fill);
    color: var(--on-fill);
  }
</style>
