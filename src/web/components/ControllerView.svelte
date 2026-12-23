<script lang="ts">
  import CompactSwitch from "./CompactSwitch.svelte";
  import { listKeys, revealPicked, onHead } from "../listkeys";
  import { tick as settled, untrack, type Snippet } from "svelte";
  /**
   * The Controller view (design-v0.4 §4; v0.8 E348): a list, a page and its fly-out, as every Design view. The list is
   * *Unallocated*, one row until something's in it, then the controller's modules in rail order with how full each is.
   * The page keeps the rail on top (pick a module, or drag it along); under it the picked module, its head and its
   * channels as a table, each with the point on it. A point goes on a channel when you drag it there (or pick the
   * channel in the table); nothing is allocated for you, and a channel only takes a point of a type it serves. A
   * channel picked opens in the fly-out; the module's settings are its *Set up*.
   */
  import { allocate, channelKind, channelRefuses, channelTypes, noChannelReason, takenTypes, pointOnChannel, pointType, unallocated, type IoType } from "../../core/design";
  import { addController, deleteController, moveSlot, removeSlot, saveModuleDevice } from "../../core/controllers";
  import type { PlantItem } from "../../core/model";
  import ControllerProps from "./ControllerProps.svelte";
  import DesignProps from "./DesignProps.svelte";
  import Flyout from "./Flyout.svelte";
  import PointFly from "./PointFly.svelte";
  import Icon from "./Icon.svelte";
  import { outputLimit, viewsOf } from "../../core/modules";
  import { channelFlags, plantFlags } from "../checkdots";
  import { channelMark, itemMarks } from "../pointstatus";
  import { controllerTag, moduleTypeName, modulesOf, slotAddress } from "../../core/modules";
  import { plantLabel } from "../../core/ops";
  import { formLabel, pointRef } from "../../core/points";
  import RuleSection from "./RuleSection.svelte";
  import { terminalLabel } from "../../core/terminals";
  import type { Editor } from "../editor.svelte";
  import TermFoot from "./TermFoot.svelte";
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
  /** A channel picked (v0.9 E60): its fly-out has Set up and Expectations, the tab the editor's, as a point's is. */
  const isChannel = $derived(!!picked && !!picked.plant.module && channelTypes(picked.plant, picked.point).length > 0);
  const chanTab = $derived(editor.pointTab === "expectations" ? "expectations" : "setup");
  const chanExps = $derived.by(() => {
    if (!picked) return 0;
    const self = pointRef(picked.plant.id, picked.point.name);
    return editor.project.expectations.filter((x) => x.point === self || (x.kind === "never" && x.when.some((c) => c.ref === self))).length;
  });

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
  const modulePicked = (id: string) => editor.designPick.plant.length === 1 && editor.designPick.plant[0] === id && !editor.designPick.point;
  /** A module's row or rail tile opens its page; on the open module's, it goes back to the overview (v0.9 E67). */
  function openModule(id: string) {
    editor.designPick = modulePicked(id) ? { plant: [] } : { plant: [id] };
  }
  /** A channel on a module's card (v0.9 E134): its module's page, the channel picked and its fly-out on *Set up*. */
  function openChannel(module: string, point: string) {
    editor.pointTab = "setup";
    editor.designPick = { plant: [module], point };
  }
  let foot: TermFoot | undefined = $state();
  let termsOpen = $state(false);
  /**
   * A module's kind by its channels (v0.9 E135), for its head's colour, as the *DI*, *AI*, *DO*, *AO* pills have it: all
   * of one type, that type's; all universal, universal's (v0.9 E198); of more than one, the mixed tone; with no channels, none.
   */
  function ioKind(m: PlantItem): string {
    const kinds = new Set((m.points ?? []).map((q) => channelKind(m, q)).filter(Boolean));
    if (!kinds.size) return "";
    if ([...kinds].every((k) => k === "UI" || k === "UIO")) return "io-uio";
    const one = kinds.size === 1 ? [...kinds][0]! : "";
    return one === "DI" || one === "DO" || one === "AI" || one === "AO" ? `io-${one.toLowerCase()}` : "io-mixed";
  }
  /**
   * The controller's page (v0.9 E312): its settings in place and every module's channels, opened by its one row,
   * *Controller: set-up and channels*, and shown too with nothing picked (E67's overview, which it now is).
   */
  const ctrlPage = $derived(!editor.designPick.plant.length && editor.designPick.slot === undefined);
  /** Its folded controllers (v0.9 E312): the header folds its rows away. */
  let ctrlFolded: string[] = $state([]);
  const foldCtrl = (id: string) => (ctrlFolded = ctrlFolded.includes(id) ? ctrlFolded.filter((x) => x !== id) : [...ctrlFolded, id]);
  /** The module the page shows (v0.8 E348): the one picked, or the one whose channel is. */
  const shown = $derived.by(() => {
    const id = editor.designPick.plant[0];
    const m = id ? editor.project.plant.find((p) => p.id === id) : undefined;
    return m?.module ? m : undefined;
  });
  const flags = $derived(plantFlags(editor.project, editor.findings));
  let onlyCheck = $state(false);
  const flaggedMods = $derived(editor.project.plant.filter((p) => p.module && flags.has(p.id)).length);
  /** A channel's Check findings (v0.8 E348): those about it in Design, and those about the point on it (v0.9 E63). */
  const chFlags = $derived(channelFlags(editor.project, editor.findings));
  /** A channel's mark (v0.9 E131): the steps left on the point it has first, in Check's colour; a ! where a finding is all that's left. */
  const chMark = (m: PlantItem, ch: string) => channelMark(editor.project, pointOnChannel(editor.project, { module: m.id, point: ch }), chFlags.get(`${m.id}:${ch}`));
  const marks = $derived(itemMarks(editor.project, editor.findings));
  /** How full a module is (v0.8 E348): its channels used, or its points. */
  function fill(m: PlantItem): string {
    const chans = (m.points ?? []).filter((q) => channelTypes(m, q).length);
    if (!chans.length) return `${(m.points ?? []).length} point${(m.points ?? []).length === 1 ? "" : "s"}`;
    return `${chans.filter((q) => pointOnChannel(editor.project, { module: m.id, point: q.name })).length} of ${chans.length}`;
  }
  /** Its outputs' kind and most, as its line says (*relay, 2 A*): the most of its channels', where they have one. */
  function outputs(m: PlantItem): { type?: string; maxA?: number } {
    const ls = (m.points ?? []).map((q) => outputLimit(editor.project, m, q)).filter((l) => !!l && !l.power);
    const common = <T,>(xs: (T | undefined)[]) => {
      const n = new Map<T, number>();
      for (const x of xs) if (x !== undefined) n.set(x, (n.get(x) ?? 0) + 1);
      return [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
    };
    return { type: common(ls.map((l) => l!.type)), maxA: common(ls.map((l) => l!.maxA)) };
  }
  const outLine = (m: PlantItem) => {
    const o = outputs(m);
    return [o.type, o.maxA ? `${o.maxA} A` : ""].filter(Boolean).join(", ");
  };
  /** *Set up* (v0.8 E348): the module's settings in the fly-out, for the module it was opened on. */
  let setUpFor = $state("");
  /** A module's ··· (v0.9 E48): Save as device and Delete, the now and then of its head. */
  let modMenu = $state("");
  /** The controller deleted from its page's ··· (v0.9 E327), its modules and every view of them, once asked. */
  function deleteCtrl(id: string) {
    const c = controllers.find((x) => x.id === id);
    if (!c || !confirm(`Delete ${controllerTag(editor.project, c)} ${c.description}, its modules and every view of them?`)) return;
    if (editor.apply((p) => deleteController(p, id))) editor.designPick = { plant: [] };
  }
  $effect(() => {
    if (!modMenu) return;
    const away = (e: PointerEvent) => !(e.target as HTMLElement).closest?.(".modmenu, [aria-haspopup='menu']") && (modMenu = "");
    window.addEventListener("pointerdown", away, true);
    return () => window.removeEventListener("pointerdown", away, true);
  });
  function deleteModule(ctrl: string, at: number, m: PlantItem) {
    if (at < 0 || !confirm(`Delete ${plantLabel(m)} and every view of it?`)) return;
    if (editor.apply((p) => removeSlot(p, ctrl, at))) editor.designPick = { plant: [] };
  }
  const setUp = $derived(!!shown && setUpFor === shown.id && !picked);
  /** The pick in sight (v0.9 E336): a module, the controller or a point picked from outside the list is scrolled to. */
  let scrollBox: HTMLElement | undefined = $state();
  $effect(() => {
    const pick = editor.designPick;
    untrack(() => {
      // Its controller unfolded first, if it's folded (E312).
      const m = pick.plant.length === 1 ? editor.project.plant.find((p) => p.id === pick.plant[0] && !!p.module) : undefined;
      const c = m ? controllers.find((x) => x.slots.some((s) => s.module === m.id)) : pick.controller ? controllers.find((x) => x.id === pick.controller) : undefined;
      if (c && ctrlFolded.includes(c.id)) foldCtrl(c.id);
      // *Check* hiding its row is cleared, saying so (v0.9 E336, ruled 22 Dec 2026).
      if (m && onlyCheck && !flags.has(m.id)) {
        onlyCheck = false;
        editor.flash(`Filter cleared to show ${plantLabel(m)}`);
      }
      void settled().then(() => revealPicked(scrollBox));
    });
  });
  /** *Compact* (v0.9 E367), on to start (E363), kept on this machine: a row on one line. */
  const COMPACT = "ferrule.ctrlList.compact";
  let compact = $state(((): boolean => {
    try {
      return localStorage.getItem(COMPACT) !== "0";
    } catch {
      return true;
    }
  })());
  function setCompact(on: boolean) {
    compact = on;
    try {
      localStorage.setItem(COMPACT, on ? "1" : "0");
    } catch {
      /* kept for this session only */
    }
  }
</script>

<div class="cview" bind:this={view}>
  <!-- Its list (v0.8 E348): Unallocated, one row until something's in it; then the modules in rail order. -->
  <div
    class="panel left"
    role="list"
    ondragover={(e) => dragging && e.preventDefault()}
    ondrop={(e) => {
      e.preventDefault();
      dropBack();
    }}
  >
    <!-- Controller's own, from the bar (v0.8 E348): + Module, Unallocate, Suggest…, with its list. -->
    {#if actions}<div class="acts">{@render actions()}</div>{/if}
    <div class="scroll" class:compact use:listKeys={{ editor, name: "Modules" }} bind:this={scrollBox}>
      <!-- Its Check chip (v0.8 E348): only the modules Check flags. -->
      <div class="chiprow" role="group" aria-label="Show">
        <button class="chip" class:on={!onlyCheck} onclick={() => (onlyCheck = false)}>All</button>
        <button class="chip" class:on={onlyCheck} onclick={() => (onlyCheck = true)} title="The modules Check flags">Check {flaggedMods}</button>
        <span class="grow"></span>
        <CompactSwitch checked={compact} onchange={setCompact} />
      </div>
      <div class="urow" class:some={left.length > 0} title="Drag a point here to take it off its channel">
        <span><strong>Unallocated</strong><span class="dim">&nbsp;· drag here to take off</span></span>
        <span class="count" class:zero={!left.length}>{left.length}</span>
      </div>
      {#each left as u (u.plant.id + "\u0000" + u.point.name)}
        {@const t = pointType(u.point.form)}
        {@const why = noChannelReason(editor.project, u.point)}
        <div
          class="pt"
          role="button"
          tabindex="-1"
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
      {#if picked && pickedReason}
        <p class="err">No channel takes {plantLabel(picked.plant)} {picked.point.name}: {pickedReason}.</p>
      {/if}
      {#each controllers as c (c.id)}
        {@const mods = modulesOf(editor.project, c)}
        <!-- Its header folds and unfolds it (v0.9 E312, as a system's, E307), no longer a hidden button to its page. -->
        <div class="crow ghead" role="button" tabindex="-1" aria-expanded={!ctrlFolded.includes(c.id)} title={ctrlFolded.includes(c.id) ? "Show its modules" : "Fold it away"} onclick={onHead(() => foldCtrl(c.id))} onkeydown={() => {}}>
          <span class="fold" aria-hidden="true">{ctrlFolded.includes(c.id) ? "▸" : "▾"}</span> {controllerTag(editor.project, c)} {c.description || "Controller"} · {c.slots.length} module{c.slots.length === 1 ? "" : "s"}
        </div>
        {#if !ctrlFolded.includes(c.id)}
        <!-- The one way to its page (v0.9 E312; *Overview* before): its set-up, in place, and every module's channels. -->
        <div class="mrow ov" role="button" tabindex="-1" class:picked={ctrlPage} onclick={() => (editor.designPick = { plant: [], controller: c.id })} onkeydown={() => {}} title="Its description and module views, and every module's channels side by side">
          <strong>Controller: set-up and channels</strong>
          <span class="dim">its settings, and every module's channels</span>
        </div>
        {#each c.slots as sl, i (sl.module ?? `spare-${i}`)}
          {@const m = mods.find((x) => x.id === sl.module)}
          {#if m && (!onlyCheck || flags.has(m.id))}
            {@const mk = marks.get(m.id)}
            <div class="mrow" data-module={m.id} role="button" tabindex="-1" class:picked={shown?.id === m.id} onclick={() => openModule(m.id)} onkeydown={() => {}}>
              <strong>{plantLabel(m)}</strong>
              <span class="dim fill">{fill(m)}</span>
              <span class="dim">{moduleTypeName(m.module!)}{outLine(m) ? ` · ${outLine(m)}` : ""}</span>
              {#if mk}<span class="dot {mk.level}" title={mk.said}>{mk.text}</span>{/if}
            </div>
          {:else if !m && !onlyCheck}
            <div class="mrow spare" role="button" tabindex="-1" class:picked={editor.designPick.controller === c.id && editor.designPick.slot === i} onclick={() => (editor.designPick = { plant: [], controller: c.id, slot: i })} onkeydown={() => {}}>
              <strong>—</strong><span></span><span class="dim">Spare slot</span>
            </div>
          {/if}
        {/each}
        {/if}
      {/each}
    </div>
  </div>

  <div class="panel main">
    <div class="prow">
      <div class="ccol">
      <div class="cpage">
        {#if !controllers.length}
          <div class="empty">
            <p>This panel has no controller yet. A panel has one: anything outside it is plant.</p>
            <button onclick={newController}>Add the controller</button>
            <p class="hint">Then add its modules in rail order with <strong>+ Module</strong>.</p>
          </div>
        {/if}
        {#each controllers as c (c.id)}
          {@const mods = modulesOf(editor.project, c)}
          <!-- The rail on top (v0.8 E348): every module in order; pick one, or drag it along (A67). -->
          <div class="rail" role="list">
            {#each c.slots as sl, i (sl.module ?? `spare-${i}`)}
              {@const m = mods.find((x) => x.id === sl.module)}
              <div
                class="slot"
                data-module={m?.id}
                role="button"
                class:spare={!m}
                class:picked={m ? shown?.id === m.id : editor.designPick.controller === c.id && editor.designPick.slot === i}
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
                onclick={() => (m ? openModule(m.id) : (editor.designPick = { plant: [], controller: c.id, slot: i }))}
                onkeydown={() => {}}
                tabindex="0"
                title={m ? `${plantLabel(m)}: drag along the rail to move it` : "Spare slot"}
              >
                <strong>{m ? moduleTypeName(m.module) : "Spare"}</strong>
                <span>{slotAddress(editor.project, c, i)}</span>
              </div>
            {/each}
          </div>
          {#if shown && mods.some((x) => x.id === shown.id)}
            {@const m = shown}
            {@const at = c.slots.findIndex((x) => x.module === m.id)}
            {@const chans = (m.points ?? []).filter((q) => channelTypes(m, q).length)}
            <!-- A module's other points: a power input, a serial port; a host's beside its channels (v0.6 E24). -->
            {@const others = (m.points ?? []).filter((q) => !channelTypes(m, q).length)}
            <!-- Its head (v0.8 E348): its tag, a line saying what it is with its few numbers, and its icon buttons. -->
            <div class="phead {ioKind(m)}">
              <span class="tile"><Icon name="controllers" size={18} /></span>
              <div class="ptitle">
                <strong class="tag">{plantLabel(m)}</strong>
                <!-- Its views' link here, in its summary (v0.9 E330, from under its steps): *sheet 33, column 7*. -->
                <span class="sub">{[moduleTypeName(m.module!), `module ${c.slots.findIndex((x) => x.module === m.id) + 1} of ${controllerTag(editor.project, c)} ${c.description || "Controller"}`, outLine(m), chans.length ? `${fill(m)} used` : fill(m)].filter(Boolean).join(" · ")}{#each viewsOf(editor.project, m.id) as v (v.el.id)}{" · "}<button class="link" onclick={() => editor.goTo(v.el.id)} title="Go to it on the drawing">sheet {v.page.number}, column {v.address.split("-")[1]}</button>{:else}{" · not drawn yet"}{/each}</span>
              </div>
              <span class="grow"></span>
              <!-- Its actions in sight, above its channels (v0.9 E48, as Equipment's head, review P4, P5): its moves as two
                   arrow icons (v0.9 E323, R54's P12: *← Move* and *Move →* as text before), Terminals and Set up; Delete,
                   now and then, in its ···. Dragging it along the rail moves it too. -->
              <button class="icon" disabled={at <= 0} onclick={() => editor.apply((p) => moveSlot(p, c.id, at, at - 1))} title="Move it one place left along the rail" aria-label="Move it one place left along the rail"><Icon name="left" /></button>
              <button class="icon" disabled={at >= c.slots.length - 1} onclick={() => editor.apply((p) => moveSlot(p, c.id, at, at + 1))} title="Move it one place right along the rail" aria-label="Move it one place right along the rail"><Icon name="right" /></button>
              <button class="icon" class:active={termsOpen} onclick={() => foot?.toggle()} title="Terminals: open its table at the page's foot, generated from its channels or typed"><Icon name="terminals" /></button>
              <button class="icon" class:active={setUp} onclick={() => ((setUpFor = setUp ? "" : m.id), picked && (editor.designPick = { plant: [m.id] }))} title="Set up: its type, channels, address, device, and its terminals, moves and delete"><Icon name="setup" /></button>
              <button class="icon" class:active={modMenu === m.id} onclick={() => (modMenu = modMenu === m.id ? "" : m.id)} title="More: Save as device, Delete" aria-haspopup="menu"><Icon name="more" /></button>
              {#if modMenu === m.id}
                <div class="modmenu" role="menu">
                  {#if !m.device}<button role="menuitem" title="Keep it as a device, its type, channels, terminals and points, so the next one is added whole from + Module" onclick={() => ((modMenu = ""), editor.apply((p) => void saveModuleDevice(p, m.id)))}>Save as device</button>{/if}
                  <button role="menuitem" class="danger" onclick={() => ((modMenu = ""), deleteModule(c.id, at, m))}>Delete</button>
                </div>
              {/if}
            </div>
            {#if chans.length}
              <div class="card" data-module={m.id}>
                <div class="chead">
                  <span class="tile sm"><Icon name="channel" size={14} /></span>
                  <strong>Channels</strong><span class="dim">{chans.length}</span>
                  <span class="q" title="Its channels, each with the point on it: drag a point from Unallocated onto one, or pick one to set it up in the fly-out">?</span>
                </div>
                <table class="chans">
                  <thead><tr><th>Channel</th><th>Type</th><th>Point</th><th>Signal</th><th>Output</th><th>Max</th><th></th></tr></thead>
                  <tbody>
                    {#each chans as ch (ch.name)}
                      {@const on = pointOnChannel(editor.project, { module: m.id, point: ch.name })}
                      {@const kind = channelKind(m, ch)}
                      {@const k = key(m.id, ch.name)}
                      {@const lim = outputLimit(editor.project, m, ch)}
                      {@const odd = !!lim && !lim.power && ((outputs(m).type && lim.type !== outputs(m).type) || (outputs(m).maxA && lim.maxA !== outputs(m).maxA))}
                      {@const cf = chMark(m, ch.name)}
                      <tr
                        class="ch"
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
                      >
                        <td class="cname">{ch.name}</td>
                        <td>{#if kind}<TypeBadge type={kind} />{/if}</td>
                        <td>
                          {#if on}
                            <span class="on" role="listitem" draggable="true" ondragstart={(e) => startDrag(e, on.plant, on.point.name)} ondragend={() => ((dragging = null), (over = null))} title="Drag it to another channel, or back to Unallocated">{plantLabel(on.plant)} {on.point.name}</span>
                          {:else}
                            <span class="pill">spare</span>{#if ch.label}<span class="dim"> · {ch.label}</span>{/if}
                          {/if}
                        </td>
                        <td class="dim">{(on ? on.point.signal : ch.signal) ?? ""}</td>
                        <!-- Its kind (v0.8 E338): an override of its module's marked amber. -->
                        <td>{#if lim?.type}<span class="pill" class:amber={odd}>{lim.type}{odd ? " · set here" : ""}</span>{/if}</td>
                        <td class="dim">{lim?.maxA ? `${lim.maxA} A` : ""}</td>
                        <td class="end">{#if cf}<span class="dot {cf.level}" title={cf.said}>{cf.text}</span>{/if}<Icon name="setup" size={14} /></td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            {/if}
            {#if others.length}
              <div class="card">
                <div class="chead"><strong>Its other points</strong><span class="q" title="A power input, a power output, a comms port: points that aren't channels">?</span></div>
                <table class="chans">
                  <tbody>
                    {#each others as q (q.name)}
                      <tr class="ch" class:picked={editor.designPick.plant[0] === m.id && editor.designPick.point === q.name} onclick={() => (editor.designPick = { plant: [m.id], point: q.name })}>
                        <td class="cname">{q.name}</td>
                        <td class="dim" colspan="5">{q.form === "none" ? "no form yet" : formLabel(q.form).toLowerCase()}{q.pins.length ? ` · ${q.pins.map((t) => terminalLabel(m, t)).join(" ")}` : ""}</td>
                        <td class="end"><Icon name="setup" size={14} /></td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            {/if}
            {#if !chans.length && !others.length}
              <p class="hint pad">{(m.terminals ?? []).length ? `${(m.terminals ?? []).length} terminals, no points: Terminals, in its head, groups them.` : "No terminals yet: Terminals, in its head, makes them."}</p>
            {/if}
          {:else}
            {#if ctrlPage}
              <!-- The controller's page as every page (v0.9 E327, R54's P4 and P5): its head, its settings in place under
                   it, and *Delete* in its ···. Its *Prefix* went with v0.9 E288. -->
              <div class="phead">
                <span class="tile"><Icon name="controllers" size={18} /></span>
                <div class="ptitle">
                  <strong class="tag">{controllerTag(editor.project, c)}</strong>
                  <span class="sub">the panel's controller · {c.slots.length} module{c.slots.length === 1 ? "" : "s"}</span>
                </div>
                <span class="grow"></span>
                <button class="icon" class:active={modMenu === `ctrl:${c.id}`} onclick={() => (modMenu = modMenu === `ctrl:${c.id}` ? "" : `ctrl:${c.id}`)} title="More: Delete" aria-haspopup="menu"><Icon name="more" /></button>
                {#if modMenu === `ctrl:${c.id}`}
                  <div class="modmenu" role="menu">
                    <button role="menuitem" class="danger" onclick={() => ((modMenu = ""), deleteCtrl(c.id))}>Delete</button>
                  </div>
                {/if}
              </div>
            {/if}
            {#if ctrlPage || (editor.designPick.controller === c.id && !editor.designPick.plant.length)}
              <!-- The controller itself, its settings in place (v0.9 E312), or a spare slot's. -->
              <div class="card"><div class="cbody"><ControllerProps {editor} part="strip" /></div></div>
            {/if}
            {#if !(editor.designPick.controller === c.id && editor.designPick.slot !== undefined)}
              {#if mods.length}
                <!-- The overview (v0.9 E47, back from before v0.8 E348): with the controller picked or no module, every
                     module side by side in rail order, each with its channels and their points; a module's head opens
                     its page, as the rail and the list do. -->
                <div class="overview" role="list">
                  {#each c.slots as sl, i (sl.module ?? `spare-${i}`)}
                    {@const om = mods.find((x) => x.id === sl.module)}
                    {#if om}
                      {@const ochans = (om.points ?? []).filter((q) => channelTypes(om, q).length)}
                      {@const of = marks.get(om.id)}
                      <div class="ocard" role="listitem" data-module={om.id}>
                        <button class="ohead {ioKind(om)}" onclick={() => (editor.designPick = { plant: [om.id] })} title="Open {plantLabel(om)}'s page">
                          <strong>{plantLabel(om)}</strong>
                          <span class="dim">{moduleTypeName(om.module!)} · {fill(om)}</span>
                          {#if of}<span class="dot {of.level}" title={of.said}>{of.text}</span>{/if}
                        </button>
                        {#if ochans.length}
                          <table class="ochans">
                            <tbody>
                              {#each ochans as ch (ch.name)}
                                {@const on = pointOnChannel(editor.project, { module: om.id, point: ch.name })}
                                {@const cf = chMark(om, ch.name)}
                                <!-- A channel opens its module with it picked, its fly-out shown (v0.9 E134). -->
                                <tr onclick={() => openChannel(om.id, ch.name)} title="Open {plantLabel(om)} with {ch.name} picked">
                                  <td class="cname">{ch.name}</td>
                                  <td>{#if on}<span title={on.point.signal ?? ""}>{plantLabel(on.plant)} {on.point.name}</span>{:else}<span class="pill">spare</span>{/if}</td>
                                  <td class="end">{#if cf}<span class="dot {cf.level}" title={cf.said}>{cf.text}</span>{/if}</td>
                                </tr>
                              {/each}
                            </tbody>
                          </table>
                        {:else}
                          <p class="hint opad">{(om.points ?? []).length} point{(om.points ?? []).length === 1 ? "" : "s"}, no channels</p>
                        {/if}
                      </div>
                    {:else}
                      <div class="ocard spare" role="listitem"><div class="ohead"><strong>—</strong><span class="dim">Spare slot</span></div></div>
                    {/if}
                  {/each}
                </div>
              {:else}
                <p class="hint pad">No modules yet: add them in rail order with <strong>+ Module</strong>.</p>
              {/if}
            {/if}
          {/if}
        {/each}
      </div>
      {#if shown}
        <!-- Its terminals at the page's foot (v0.9 E136), as a plant's are: a click opens the table upward. It was a window. -->
        <TermFoot bind:this={foot} bind:open={termsOpen} {editor} item={shown} said={`${(shown.terminals ?? []).length}`} />
      {/if}
      </div>
      {#if picked && plantPointPicked}
        <!-- A field plant's point picked from Unallocated (v0.8 E346): its own fly-out, as on its page. -->
        <PointFly {editor} plant={picked.plant} point={picked.point} onclose={() => (editor.designPick = { plant: [picked.plant.id] })} />
      {:else if picked}
        <!-- A channel's or a point's details, in the fly-out (v0.8 E348; E321's panel): a field plant's point (picked from
             Unallocated) as its own, a module's channel or point as the channel's. ✕ or Esc closes it. -->
        <!-- A channel's fly-out has Expectations, as a point's has (v0.9 E60): its tabs, Set up and Expectations. -->
        {#if isChannel}
          <Flyout title="Channel: {picked.point.name}" hint="of {plantLabel(picked.plant)} · {moduleTypeName(picked.plant.module!)} · Esc closes it" icon="channel" onclose={() => (editor.designPick = { plant: [picked.plant.id] })} done>
            {#snippet tabs()}
              <button class="ftab" class:on={chanTab === "setup"} onclick={() => (editor.pointTab = "setup")}>Set up</button>
              <button class="ftab" class:on={chanTab === "expectations"} onclick={() => (editor.pointTab = "expectations")}>Expectations <span class="fdot" class:none={!chanExps}>{chanExps}</span></button>
            {/snippet}
            {#if chanTab === "expectations"}
              <RuleSection {editor} mode="expectation" plant={picked.plant} point={picked.point} />
            {:else}
              <ControllerProps {editor} part="point" />
            {/if}
          </Flyout>
        {:else}
          <Flyout
            title="Point: {picked.point.name}"
            hint="of {plantLabel(picked.plant)}{picked.plant.module ? ` · ${moduleTypeName(picked.plant.module)}` : ''} · Esc closes it"
            icon="points"
            onclose={() => (editor.designPick = { plant: [picked.plant.id] })}
            done
          >
            <ControllerProps {editor} part="point" />
          </Flyout>
        {/if}
      {:else if shown && setUp}
        <Flyout title="Module: {plantLabel(shown)}" hint="{moduleTypeName(shown.module!)} · Esc closes it" icon="setup" onclose={() => (setUpFor = "")} done>
          <ControllerProps {editor} part="strip" />
        </Flyout>
      {/if}
    </div>
  </div>
</div>

<style>
  button.ftab {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: none;
    padding: 6px 8px;
    color: var(--text-2);
  }
  button.ftab.on {
    color: var(--accent);
    border-bottom-color: var(--accent);
  }
  .fdot {
    min-width: 15px;
    height: 15px;
    border-radius: 8px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 15px;
    text-align: center;
    background: var(--accent);
    color: var(--on-accent);
  }
  .fdot.none {
    background: var(--raised);
    color: var(--text-3);
  }
  .chiprow {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    border-bottom: 1px solid var(--line);
  }
  .chip {
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 8px;
    font-size: 12px;
    background: none;
  }
  .chip.on {
    border-color: var(--accent);
    background: var(--picked);
    color: var(--accent);
  }
  .cview {
    display: grid;
    /* One width across Design's views, Equipment's (v0.9 E57). */
    grid-template-columns: var(--design-list, 360px) minmax(0, 1fr);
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
  .panel.main {
    background: none;
    border: none;
    border-radius: 0;
    overflow: visible;
  }
  /* Its list's own (v0.8 E348): + Module, Unallocate, Suggest…. */
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--line);
  }
  .scroll {
    background: color-mix(in srgb, var(--raised) 60%, var(--panel)); /* reads as one scroll area (v0.9 E46): a tint off its panel */
    overflow: auto;
    flex: 1;
  }
  /* Unallocated (v0.8 E348): one row until something's in it. */
  .urow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 12px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .urow.some {
    background: var(--raised);
  }
  .count {
    min-width: 18px;
    padding: 0 5px;
    border-radius: 9px;
    background: var(--warn);
    color: var(--on-accent);
    font-size: 11px;
    text-align: center;
  }
  .count.zero {
    background: var(--raised);
    color: var(--text-3);
    border: 1px solid var(--line);
  }
  .pt {
    display: grid;
    grid-template-columns: 6em 1fr auto;
    gap: 6px;
    align-items: center;
    padding: 5px 12px 5px 20px;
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
  .crow {
    display: block;
    width: 100%;
    padding: 8px 12px 6px;
    border: none;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
    background: none;
    text-align: left;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-2);
    cursor: pointer;
  }
  /* Lit on hover as one button (v0.9 E312, E307). */
  .crow:hover {
    background: var(--hover);
  }
  .crow .fold {
    display: inline-block;
    width: 12px;
  }
  /* Compact (v0.9 E367): a row on one line: its name, what it is, its count, its mark. */
  .compact .mrow {
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    padding-top: 3px;
    padding-bottom: 3px;
  }
  .compact .mrow > strong {
    grid-column: 1;
    grid-row: 1;
    white-space: nowrap;
  }
  .compact .mrow > .dim:not(.fill) {
    grid-column: 2 !important;
    grid-row: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .compact .mrow > .dim.fill {
    grid-column: 3;
    grid-row: 1;
    white-space: nowrap;
  }
  .compact .mrow > .dot {
    grid-column: 4;
    grid-row: 1;
  }
  .mrow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 1px 8px;
    padding: 6px 10px 6px 20px;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    cursor: pointer;
  }
  .mrow > .dim:last-of-type {
    grid-column: 1 / 3;
    font-size: 12px;
  }
  .mrow .fill {
    font-size: 12px;
    grid-column: 2;
    grid-row: 1;
  }
  .mrow .dot {
    grid-column: 3;
    grid-row: 1 / 3;
  }
  .mrow:hover {
    background: var(--hover);
  }
  .mrow.picked {
    background: var(--picked);
    box-shadow: inset 3px 0 0 var(--accent);
  }
  .mrow.spare {
    color: var(--text-3);
  }
  /* The overview's row (v0.9 E67): a row like a module's, at the head of the modules. */
  .mrow.ov > .dim {
    grid-column: 1 / 3;
    font-size: 12px;
  }
  .dot {
    align-self: start;
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 16px;
    text-align: center;
    color: var(--on-accent);
    display: inline-block;
  }
  td .dot {
    margin-right: 6px;
    vertical-align: middle;
  }
  .dot.error {
    background: var(--error);
  }
  .dot.warning {
    background: var(--warn);
  }
  /* The page and its fly-out (v0.8 E348). */
  .prow {
    position: relative;
    display: flex;
    height: 100%;
    min-height: 0;
  }
  .ccol {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  /* A module's head by its IO type (v0.9 E135), in the pills' colours; its page's with room under the bar. */
  .phead {
    padding: 8px 8px 6px;
    border-radius: 6px;
  }
  button.ohead.io-di,
  .phead.io-di {
    background: var(--picked);
    box-shadow: inset 0 3px 0 var(--accent);
  }
  button.ohead.io-do,
  .phead.io-do {
    background: var(--warn-bg);
    box-shadow: inset 0 3px 0 var(--warn);
  }
  button.ohead.io-ai,
  .phead.io-ai {
    background: var(--good-bg);
    box-shadow: inset 0 3px 0 var(--good);
  }
  button.ohead.io-ao,
  .phead.io-ao {
    background: var(--violet-bg);
    box-shadow: inset 0 3px 0 var(--violet);
  }
  button.ohead.io-uio,
  .phead.io-uio {
    background: var(--cyan-bg);
    box-shadow: inset 0 3px 0 var(--cyan);
  }
  button.ohead.io-mixed,
  .phead.io-mixed {
    background: var(--raised);
    box-shadow: inset 0 3px 0 var(--text-3);
  }
  .ochans tr {
    cursor: pointer;
  }
  .ochans tr:hover {
    background: var(--hover);
  }
  .cpage {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 0 2px 10px;
    overflow: auto;
    min-height: 0;
  }
  /* Nothing on the page is squeezed to fit (v0.9 E353): the page scrolls. A card with its overflow hidden, the
     controller's settings among them, shrank to nothing where the modules' cards didn't fit the window's height. */
  .cpage > :global(*) {
    flex-shrink: 0;
  }
  .rail {
    display: flex;
    flex-wrap: wrap;
    gap: 0;
    padding: 10px 12px 12px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: repeating-linear-gradient(90deg, var(--line) 0 8px, transparent 8px 14px) left calc(100% - 6px) / 100% 4px no-repeat, var(--panel);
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
  .phead {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .tag {
    font-size: 16px;
  }
  .ptitle {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .sub {
    font-size: 12px;
    color: var(--text-2);
  }
  .tile {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 6px;
    background: var(--picked);
    color: var(--accent);
    flex: none;
  }
  .tile.sm {
    width: 22px;
    height: 22px;
    border-radius: 5px;
  }
  .grow {
    flex: 1;
  }
  .card {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
  }
  .cbody {
    padding: 10px 12px;
  }
  .chead {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-bottom: 1px solid var(--line);
  }
  .q {
    display: inline-grid;
    place-items: center;
    width: 16px;
    height: 16px;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    font-size: 11px;
    color: var(--text-3);
    cursor: help;
  }
  table.chans {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  .chans th {
    text-align: left;
    font-weight: 600;
    font-size: 11px;
    color: var(--text-3);
    padding: 5px 10px;
    border-bottom: 1px solid var(--line);
  }
  .chans td {
    padding: 4px 10px;
    border-bottom: 1px solid var(--line);
  }
  .chans td.end :global(svg) {
    display: inline-block;
    vertical-align: middle;
  }
  .chans td.end {
    white-space: nowrap;
    text-align: right;
    color: var(--text-3);
    white-space: nowrap;
  }
  tr.ch {
    cursor: pointer;
  }
  tr.ch:hover {
    background: var(--hover);
  }
  tr.ch.ok {
    background: var(--raised);
  }
  tr.ch.no {
    opacity: 0.45;
  }
  tr.ch.over {
    background: var(--good-bg);
    outline: 2px solid var(--good);
    outline-offset: -2px;
  }
  tr.ch.picked {
    background: var(--picked);
  }
  .cname {
    color: var(--text-2);
    font-weight: 600;
  }
  .on {
    cursor: grab;
  }
  .pill {
    border: 1px solid var(--line);
    border-radius: 9px;
    padding: 0 7px;
    font-size: 12px;
    color: var(--text-2);
  }
  .pill.amber {
    border-color: var(--warn);
    color: var(--warn);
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
  button.icon {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    padding: 0;
  }
  button.icon.active {
    border-color: var(--accent);
    color: var(--accent);
    background: var(--picked);
  }
  /* The overview (v0.9 E47): the modules side by side in rail order, as many across as fit, each a card. */
  .overview {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 10px;
    padding: 10px;
  }
  .ocard {
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
  }
  .ocard.spare {
    border-style: dashed;
  }
  .ohead {
    display: flex;
    align-items: baseline;
    gap: 8px;
    width: 100%;
    padding: 7px 10px;
    border: none;
    border-bottom: 1px solid var(--line);
    background: var(--raised);
    color: var(--text);
    text-align: left;
    font: inherit;
  }
  button.ohead:hover {
    background: var(--hover);
  }
  .ohead .dot {
    margin-left: auto;
  }
  .ochans {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  .ochans td {
    padding: 3px 10px;
    border-bottom: 1px solid var(--line);
  }
  .ochans tr:last-child td {
    border-bottom: none;
  }
  .ochans .cname {
    width: 3.5em;
    color: var(--text-2);
  }
  .opad {
    padding: 6px 10px;
  }
  /* A module's head (v0.9 E48): its moves as small buttons, its ··· a menu under it. */
  .small {
    font-size: 12px;
    padding: 3px 8px;
  }
  .phead {
    position: relative;
  }
  .modmenu {
    position: absolute;
    right: 8px;
    top: 100%;
    z-index: 6;
    display: flex;
    flex-direction: column;
    min-width: 150px;
    padding: 4px;
    background: var(--raised);
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    box-shadow: 0 6px 16px var(--shadow);
  }
  .modmenu button {
    border: none;
    background: none;
    text-align: left;
    padding: 5px 8px;
    border-radius: 4px;
    color: var(--text);
  }
  .modmenu button:hover {
    background: var(--hover);
  }
  .modmenu .danger {
    color: var(--error);
  }
</style>
