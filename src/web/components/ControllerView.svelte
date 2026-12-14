<script lang="ts">
  import type { Snippet } from "svelte";
  /**
   * The Controller view (design-v0.4 §4): the panel's controller, its
   * modules in rail order with each channel and the point on it, and the
   * points still to allocate. A point goes on a channel when you drag it
   * there (or pick the channel in the table); nothing is allocated for you,
   * and a channel only takes a point of a type it serves.
   */
  import { allocate, channelKind, channelRefuses, channelTypes, noChannelReason, takenTypes, pointOnChannel, pointType, unallocated, type IoType } from "../../core/design";
  import { addController, moveSlot } from "../../core/controllers";
  import type { PlantItem } from "../../core/model";
  import ControllerProps from "./ControllerProps.svelte";
  import DesignProps from "./DesignProps.svelte";
  import PointPanel from "./PointPanel.svelte";
  import { controllerTag, moduleTypeName, modulesOf, slotAddress } from "../../core/modules";
  import { plantLabel } from "../../core/ops";
  import { formLabel } from "../../core/points";
  import { terminalLabel } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";
  import TypeBadge from "./TypeBadge.svelte";

  let { editor, actions }: { editor: Editor; actions?: Snippet } = $props();

  const controllers = $derived(editor.project.controllers ?? []);
  const left = $derived(unallocated(editor.project));
  const pick = $derived(editor.designPick);
  const picked = $derived.by(() => {
    const plant = pick.plant.length === 1 ? editor.project.plant.find((p) => p.id === pick.plant[0]) : undefined;
    const point = plant?.points?.find((q) => q.name === pick.point);
    return plant && point ? { plant, point } : undefined;
  });
  const pickedReason = $derived(picked && !picked.point.channel ? noChannelReason(editor.project, picked.point) : undefined);

  /** The point being dragged, and the type it needs: channels that can't take it don't light up. */
  let dragging: { plant: string; point: string; type: IoType } | null = $state(null);
  let over: string | null = $state(null);

  function startDrag(e: DragEvent, plant: PlantItem, name: string) {
    const point = plant.points?.find((q) => q.name === name);
    const type = point && pointType(point.form);
    if (!type) return;
    dragging = { plant: plant.id, point: name, type };
    e.dataTransfer?.setData("text/plain", `${plantLabel(plant)} ${name}`);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
    editor.designPick = { plant: [plant.id], point: name };
  }

  const key = (m: string, c: string) => `${m}\u0000${c}`;
  function canTake(module: PlantItem, ch: string): boolean {
    if (!dragging) return false;
    const channel = module.points?.find((q) => q.name === ch);
    if (!channel || !takenTypes(editor.project, module, channel).includes(dragging.type)) return false;
    // Its device's capabilities (v0.8 E340, E341): a channel that doesn't take this point isn't offered.
    const pt = editor.project.plant.find((x) => x.id === dragging!.plant)?.points?.find((q) => q.name === dragging!.point);
    if (pt && channelRefuses(editor.project, module, channel, pt)) return false;
    const on = pointOnChannel(editor.project, { module: module.id, point: ch });
    return !on || (on.plant.id === dragging.plant && on.point.name === dragging.point);
  }
  function drop(module: PlantItem, ch: string) {
    const d = dragging;
    dragging = null;
    over = null;
    if (d) editor.apply((p) => allocate(p, d.plant, d.point, { module: module.id, point: ch }));
  }
  function dropBack() {
    const d = dragging;
    dragging = null;
    if (d) editor.apply((p) => allocate(p, d.plant, d.point, null));
  }

  function newController() {
    editor.apply((p) => void addController(p, "Panel controller"));
  }

  /** A field plant's point picked (from Unallocated): its own panel, as on its page in Equipment (v0.8 E292, E321). */
  const plantPointPicked = $derived(!!picked && !picked.plant.module);

  // Dragging a module along the rail (A67).
  let railDrag: { ctrl: string; from: number } | null = $state(null);
  let railOver: number | null = $state(null);
  function railDrop(ctrl: string, to: number) {
    const d = railDrag;
    railDrag = null;
    railOver = null;
    if (!d || d.ctrl !== ctrl || d.from === to) return;
    editor.apply((p) => moveSlot(p, ctrl, d.from, to));
  }
  // The picked module is brought into view, its slot on the rail and its card (v0.8 E58), as the Plant table brings its row (E50).
  let view: HTMLDivElement | undefined = $state();
  $effect(() => {
    const id = editor.designPick.plant[0];
    if (!id || !view) return;
    queueMicrotask(() => {
      for (const el of view?.querySelectorAll(`[data-module="${id}"]`) ?? []) el.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  });
  /** Where a point's panel starts (v0.8 E321): under the rail and the module's strip, beside the module cards. */
  let modsEl: HTMLDivElement | undefined = $state();
  let panelTop = $state(0);
  $effect(() => {
    void picked;
    void editor.designPick;
    if (modsEl) panelTop = modsEl.offsetTop;
  });
  const modulePicked = (id: string) => editor.designPick.plant.length === 1 && editor.designPick.plant[0] === id && !editor.designPick.point;
</script>

<div class="cview" bind:this={view}>
  <div
    class="panel left"
    role="list"
    ondragover={(e) => dragging && e.preventDefault()}
    ondrop={(e) => {
      e.preventDefault();
      dropBack();
    }}
  >
    <div class="head"><span class="title">Unallocated ({left.length})</span></div>
    <!-- Controller's own, from the bar (v0.8 E348): + Module, Unallocate, Suggest…, with its list. -->
    {#if actions}<div class="acts">{@render actions()}</div>{/if}
    <div class="scroll">
      {#each left as u (u.plant.id + "\u0000" + u.point.name)}
        {@const t = pointType(u.point.form)}
        {@const why = noChannelReason(editor.project, u.point)}
        <div
          class="pt"
          role="button"
          tabindex="0"
          class:picked={picked?.plant === u.plant && picked.point === u.point}
          class:stuck={!!why}
          draggable={!why}
          ondragstart={(e) => startDrag(e, u.plant, u.point.name)}
          ondragend={() => ((dragging = null), (over = null))}
          onclick={() => (editor.designPick = { plant: [u.plant.id], point: u.point.name })}
          onkeydown={(e) => e.key === "Enter" && (editor.designPick = { plant: [u.plant.id], point: u.point.name })}
          title={why ? `No channel takes it: ${why}` : "Drag it onto a channel"}
        >
          <strong>{plantLabel(u.plant)}</strong>
          <span>{u.point.name}{#if u.point.signal}<span class="dim"> · {u.point.signal}</span>{/if}</span>
          {#if t}<TypeBadge type={t} />{/if}
        </div>
      {/each}
      {#if !left.length}<p class="hint">Every point that goes to a channel has one.</p>{/if}
      {#if picked && pickedReason}
        <p class="err">No channel takes {plantLabel(picked.plant)} {picked.point.name}: {pickedReason}.</p>
      {/if}
      <p class="hint">
        Drag a point onto a channel, or pick the channel in the table. Drag one back here to take it off. Nothing is allocated for you, and a channel only takes a point
        of a type it serves (a universal channel takes any).
      </p>
    </div>
  </div>

  <div class="panel main">
    <div class="mscroll">
    {#if !controllers.length}
      <div class="head"><span class="title">Controller</span></div>
      <div class="empty">
        <p>This panel has no controller yet. A panel has one: anything outside it is plant.</p>
        <button onclick={newController}>Add the controller</button>
        <p class="hint">Then add its modules in rail order with <strong>+ Module</strong>.</p>
      </div>
    {/if}
    {#each controllers as c (c.id)}
      {@const mods = modulesOf(editor.project, c)}
      <div class="head">
        <button class="title ctrl" class:picked={editor.designPick.controller === c.id && editor.designPick.slot === undefined} onclick={() => (editor.designPick = { plant: [], controller: c.id })} title="The controller itself: its description and prefix">{controllerTag(editor.project, c)} {c.description || "Controller"}</button>
        <span class="hint">{c.slots.length} module{c.slots.length === 1 ? "" : "s"} in rail order{controllers.length > 1 ? " · a file from before v0.4 with more than one controller" : ""}</span>
      </div>
      <!-- Every module on the rail, in order: pick one, or drag it along (A67). -->
      <div class="rail" role="list">
        {#each c.slots as sl, i (sl.module ?? `spare-${i}`)}
          {@const m = mods.find((x) => x.id === sl.module)}
          <div
            class="slot"
            data-module={m?.id}
            role="button"
            class:spare={!m}
            class:picked={m ? modulePicked(m.id) : editor.designPick.controller === c.id && editor.designPick.slot === i}
            class:over={railOver === i}
            draggable="true"
            ondragstart={(e) => {
              railDrag = { ctrl: c.id, from: i };
              e.dataTransfer?.setData("text/plain", "slot");
            }}
            ondragend={() => ((railDrag = null), (railOver = null))}
            ondragover={(e) => {
              if (railDrag) {
                e.preventDefault();
                railOver = i;
              }
            }}
            ondrop={(e) => {
              e.preventDefault();
              railDrop(c.id, i);
            }}
            onclick={() => (editor.designPick = m ? { plant: [m.id] } : { plant: [], controller: c.id, slot: i })}
            onkeydown={() => {}}
            tabindex="0"
            title={m ? `${plantLabel(m)}: drag along the rail to move it` : "Spare slot"}
          >
            <strong>{m ? moduleTypeName(m.module) : "Spare"}</strong>
            <span>{slotAddress(editor.project, c, i)}</span>
          </div>
        {/each}
      </div>
      <!-- What's picked on the rail, its settings on one line under it (v0.8 E292, option B): no card changes size. -->
      {#if (pick.plant.length === 1 && mods.some((x) => x.id === pick.plant[0])) || (pick.controller === c.id && !pick.plant.length)}
        <div class="mstrip"><ControllerProps {editor} part="strip" /></div>
      {/if}
      <div class="mods" bind:this={modsEl}>
        {#each mods as m (m.id)}
          {@const chans = (m.points ?? []).filter((q) => channelTypes(m, q).length)}
          <!-- A module's other points: a power input, a serial port; a host's beside its channels (v0.6 E24). -->
          {@const others = (m.points ?? []).filter((q) => !channelTypes(m, q).length)}
          {@const used = chans.filter((q) => pointOnChannel(editor.project, { module: m.id, point: q.name })).length}
          <div class="mod" data-module={m.id}>
            <div class="mhead" class:picked={modulePicked(m.id)} onclick={() => (editor.designPick = { plant: [m.id] })} onkeydown={() => {}} role="button" tabindex="-1"><span><strong>{plantLabel(m)}</strong> {moduleTypeName(m.module!)}</span><span class="dim">{chans.length ? `${used} of ${chans.length} used` : `${others.length} point${others.length === 1 ? "" : "s"}`}</span></div>
            {#each chans as ch (ch.name)}
              {@const on = pointOnChannel(editor.project, { module: m.id, point: ch.name })}
              {@const kind = channelKind(m, ch)}
              {@const k = key(m.id, ch.name)}
              <div
                class="ch"
                role="button"
                tabindex="-1"
                class:ok={dragging && canTake(m, ch.name)}
                class:no={dragging && !canTake(m, ch.name)}
                class:over={over === k}
                class:picked={(!!on && picked?.point === on.point) || (editor.designPick.plant[0] === m.id && editor.designPick.point === ch.name)}
                ondragover={(e) => {
                  if (canTake(m, ch.name)) {
                    e.preventDefault();
                    over = k;
                  }
                }}
                ondragleave={() => over === k && (over = null)}
                ondrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  drop(m, ch.name);
                }}
                onclick={() => (editor.designPick = { plant: [m.id], point: ch.name })}
                onkeydown={() => {}}
              >
                <span class="cname">{ch.name}</span>
                <span class="badges">{#if kind === "UI" || kind === "UIO"}<span class="uio" title={kind === "UI" ? "A universal input: takes a DI or an AI" : "A universal channel: takes any of the four"}>{kind}</span>{:else if kind}<TypeBadge type={kind} />{/if}</span>
                {#if on}
                  <span
                    class="on"
                    role="listitem"
                    draggable="true"
                    ondragstart={(e) => startDrag(e, on.plant, on.point.name)}
                    ondragend={() => ((dragging = null), (over = null))}
                    title="Drag it to another channel, or back to Unallocated">{plantLabel(on.plant)} {on.point.name}</span>
                {:else}
                  <span class="spare">{ch.label ? `spare · ${ch.label}` : "spare"}</span>
                {/if}
              </div>
            {/each}
            {#each others as q (q.name)}
              <div class="ch" class:picked={editor.designPick.plant[0] === m.id && editor.designPick.point === q.name} role="button" tabindex="-1" onclick={() => (editor.designPick = { plant: [m.id], point: q.name })} onkeydown={() => {}}>
                <span class="cname">{q.name}</span><span></span><span class="dim">{q.form === "none" ? "no form yet" : formLabel(q.form).toLowerCase()}{q.pins.length ? ` · ${q.pins.map((t) => terminalLabel(m, t)).join(" ")}` : ""}</span>
              </div>
            {/each}
            {#if !chans.length && !others.length}
              <p class="hint pad">{(m.terminals ?? []).length ? `${(m.terminals ?? []).length} terminals, no points: Terminals… in its line under the rail groups them.` : "No terminals yet: Terminals… in its line under the rail."}</p>
            {/if}
          </div>
        {/each}
        {#if !mods.length}<p class="hint pad">No modules yet: add them in rail order with <strong>+ Module</strong>.</p>{/if}
      </div>
    {/each}

    </div>
    {#if picked}
      <!-- A channel's or a point's details, in a panel at the right over the rail and its modules (v0.8 E321), as
           Equipment's: a field plant's point (picked from Unallocated) as its own, a module's channel or point as the
           channel's. The module's strip under the rail stays. ✕ or Esc closes it. -->
      <PointPanel
        title="{plantPointPicked ? 'Point' : channelTypes(picked.plant, picked.point).length ? 'Channel' : 'Point'}: {picked.point.name}"
        hint="of {plantLabel(picked.plant)}{picked.plant.module ? ` · ${moduleTypeName(picked.plant.module)}` : ''} · Esc closes it"
        top={panelTop}
        onclose={() => (editor.designPick = { plant: [picked.plant.id] })}
      >
        {#if plantPointPicked}<DesignProps {editor} part="point" />{:else}<ControllerProps {editor} part="point" />{/if}
      </PointPanel>
    {/if}
  </div>
</div>

<style>
  .cview {
    display: grid;
    grid-template-columns: 300px minmax(0, 1fr);
    gap: 10px;
    height: 100%;
    min-height: 0;
  }
  .panel {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .mscroll {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }
  /* A module's, a slot's or the controller's line under the rail (v0.8 E292). */
  .mstrip {
    margin: 0 10px 8px;
    padding: 8px 12px;
    border: 1px solid var(--accent);
    border-radius: 6px;
    background: var(--raised);
  }
  button.ctrl {
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    text-align: left;
  }
  button.ctrl.picked {
    color: var(--accent);
  }
  .rail {
    display: flex;
    flex-wrap: wrap;
    gap: 0;
    padding: 10px 12px 12px;
    border-bottom: 1px solid var(--line);
    background: repeating-linear-gradient(90deg, var(--line) 0 8px, transparent 8px 14px) left calc(100% - 6px) / 100% 4px no-repeat;
  }
  .slot {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 64px;
    padding: 6px 8px;
    border: 1px solid var(--line-strong);
    margin-right: -1px;
    background: var(--panel);
    font-size: 12px;
    cursor: grab;
  }
  .slot span {
    color: var(--text-3);
  }
  .slot.spare {
    border-style: dashed;
    color: var(--text-3);
  }
  .slot.picked {
    border: 2px solid var(--accent);
    background: var(--picked);
    z-index: 1;
  }
  .slot.over {
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .mhead.picked {
    background: var(--picked);
  }
  .head {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
  }
  /* Its list's own (v0.8 E348): + Module, Unallocate, Suggest…. */
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
  }
  .title {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text);
  }
  .scroll {
    overflow: auto;
    flex: 1;
  }
  .pt {
    display: grid;
    grid-template-columns: 6em 1fr auto;
    gap: 6px;
    align-items: center;
    padding: 5px 12px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    cursor: grab;
  }
  .pt.picked {
    background: var(--picked);
  }
  .pt.stuck {
    background: var(--error-bg);
    cursor: default;
  }
  .mods {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    align-content: start;
  }
  .mod {
    border-right: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .mhead {
    display: flex;
    justify-content: space-between;
    padding: 6px 12px;
    background: var(--raised);
    font-size: 13px;
  }
  .ch {
    display: grid;
    grid-template-columns: 4.5em 3.4em 1fr;
    gap: 6px;
    align-items: center;
    padding: 4px 12px;
    border-top: 1px solid var(--line);
    font-size: 13px;
  }
  .ch.ok {
    background: var(--raised);
  }
  .ch.no {
    opacity: 0.45;
  }
  .ch.over {
    background: var(--good-bg);
    outline: 2px solid var(--good);
    outline-offset: -2px;
  }
  .ch.picked {
    background: var(--picked);
  }
  .cname {
    color: var(--text-2);
  }
  .on {
    cursor: grab;
  }
  .spare {
    color: var(--text-3);
  }
  .uio {
    font-size: 11px;
    border: 1px solid var(--line);
    border-radius: 3px;
    padding: 0 4px;
    color: var(--text-2);
  }
  .dim {
    color: var(--text-3);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    padding: 0 12px;
  }
  .hint.pad {
    padding: 12px;
  }
  .err {
    color: var(--error);
    font-weight: 600;
    font-size: 13px;
    padding: 0 12px;
  }
  .empty {
    padding: 16px;
  }
</style>
