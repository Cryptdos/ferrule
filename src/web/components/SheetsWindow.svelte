<script lang="ts">
  /**
   * Every sheet as a picture, in order (v0.9 E869, on the user's words of 31 Dec 2026, 15:26: "a visual overview of all of the
   * sheets ... like what you see with PDF pages"). Where a new one goes is pointed at, between any two, and its title's typed as
   * it lands; one or several are dragged to where they belong; a click goes to one. It's the set the *Sheets* schedule types.
   * Opened by the sheet list's +, it asks where: `Enter` is after the one being worked on, as + alone was.
   */
  import { onMount, tick, untrack } from "svelte";
  import { resolveFields } from "../../core/fields";
  import { SHEET_MM } from "../../core/geometry";
  import type { Page, PlantItem, Project } from "../../core/model";
  import { addSheets, copySheets, dropSheets, itemsOn, moveSheets, setSheetCell, sheetsOf } from "../../core/sheetlist";
  import { leftOutText } from "../../core/copy";
  import type { Editor } from "../editor.svelte";
  import { held } from "../keys";
  import { acrossOf, cardBy, gapAt, nextDrawn, type Gap } from "../sheetcards";
  import ContextMenu, { type MenuItem } from "./ContextMenu.svelte";
  import Modal from "./Modal.svelte";
  import Sheet from "./Sheet.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();
  const pages = $derived(sheetsOf(editor.project));
  const nameOf = (p: Page) => resolveFields(p.title, editor.project) || "Untitled sheet";
  let box: HTMLElement | undefined = $state();
  /** The one being worked on; on the panel, which is no sheet, the last. */
  const here = () => (pages.find((p) => p.id === editor.pageId) ?? pages[pages.length - 1]!).id;
  let picks: string[] = $state(untrack(() => [here()]));
  /** The one a key acts from, and a new one goes after: the last picked. */
  const on = $derived(pages.findIndex((p) => p.id === picks[picks.length - 1]));
  let size = $state(180);
  const SIZES = { least: 130, most: 420 };
  const sized = (to: number) => (size = Math.max(SIZES.least, Math.min(SIZES.most, to)));
  const cards = () => [...(box?.querySelectorAll<HTMLElement>("[data-sheet]") ?? [])];
  const sight = (id: string, block: ScrollLogicalPosition = "nearest") => box?.querySelector(`[data-sheet="${id}"]`)?.scrollIntoView({ block });
  const keys = () => box?.focus({ preventScroll: true });

  // --- Their pictures ------------------------------------------------------------------------------------------------------
  // Each is drawn once it's in sight, a few a frame so the window's up at once, from the one being worked on out; and those in
  // sight again once the edits pause, as what's said on a sheet can be another's (a coil's tag on its contacts, *8 of 35*).
  let shots: Record<string, { project: Project; page: Page }> = $state.raw({});
  const seen = new Set<string>();
  const waiting = new Set<string>();
  let going = 0;
  function draw(): void {
    going = 0;
    const next = nextDrawn(waiting, pages.map((p) => p.id), picks[0] ?? here(), Object.keys(shots).length < 12 ? 4 : 2);
    if (!next.length) return waiting.clear();
    const now = { ...shots };
    for (const id of next) {
      waiting.delete(id);
      const page = seen.has(id) && pages.find((p) => p.id === id);
      if (page) now[id] = { project: editor.project, page };
    }
    shots = now;
    going = requestAnimationFrame(draw);
  }
  const want = (ids: Iterable<string>) => {
    for (const id of ids) waiting.add(id);
    going ||= requestAnimationFrame(draw);
  };
  function watch(el: HTMLElement, id: string) {
    const o = new IntersectionObserver(
      (es) => {
        if (!es[es.length - 1]!.isIntersecting) return void seen.delete(id);
        seen.add(id);
        if (shots[id]?.project !== editor.project) want([id]);
      },
      { root: box, rootMargin: "250px" },
    );
    o.observe(el);
    return { destroy: () => (o.disconnect(), seen.delete(id)) };
  }
  $effect(() => {
    void editor.project;
    const later = setTimeout(() => want(seen), 250);
    return () => clearTimeout(later);
  });
  $effect(() => () => cancelAnimationFrame(going));
  /** The worst Check has on each. */
  const dots = $derived.by(() => {
    const m = new Map<string, "error" | "warning">();
    for (const f of editor.findings) if (f.pageId && f.level !== "info" && m.get(f.pageId) !== "error") m.set(f.pageId, f.level);
    return m;
  });

  // --- Where a new one goes -------------------------------------------------------------------------------------------------
  let gap: Gap | null = $state(null);
  let naming = $state("");
  let title = $state("");
  /** One act, its title with it, each time. */
  let act = 0;
  const merge = () => `sheets ${act}`;
  async function put(at: number): Promise<void> {
    const after = at <= 0 ? "first" : pages[at - 1]!.id;
    let id = "";
    act++;
    if (!editor.apply((p) => void (id = addSheets(p, [{}], after).made[0]!), { merge: merge() })) return;
    gap = null;
    title = "";
    naming = id;
    picks = [id];
    await tick();
    sight(id);
    box?.querySelector<HTMLInputElement>("input.title")?.focus();
  }
  function rename(p: Page): void {
    act++;
    title = p.title;
    naming = p.id;
    editor.sheetAsked = false;
    void tick().then(() => box?.querySelector<HTMLInputElement>("input.title")?.select());
  }
  /** Its title typed. Asked where a new one goes, that's it: it's gone to. */
  function named(keep: boolean): void {
    const id = naming;
    if (!id) return;
    naming = "";
    const words = title.trim();
    if (keep && words !== (pages.find((p) => p.id === id)?.title ?? "")) editor.apply((p) => setSheetCell(p, id, "title", words), { merge: merge() });
    if (!editor.sheetAsked) return keys();
    editor.goToSheet(id);
    done();
  }
  /** Shut, or in a tile beside the sheet, kept there. */
  function done(): void {
    editor.sheetAsked = false;
    if (!editor.windowTile("sheets")) onclose();
  }

  // --- Picking, going and moving --------------------------------------------------------------------------------------------
  let drag: { x: number; y: number; ids: string[]; moved: boolean } | null = $state(null);
  /** Near the top or the bottom, dragged, it scrolls for as long as it's held there. */
  let rolling = 0;
  function roll(): void {
    rolling = 0;
    if (!drag?.moved || !box) return;
    const r = box.getBoundingClientRect();
    const by = drag.y < r.top + 44 ? drag.y - (r.top + 44) : drag.y > r.bottom - 44 ? drag.y - (r.bottom - 44) : 0;
    if (!by) return;
    box.scrollTop += Math.max(-22, Math.min(22, by / 2));
    gap = gapAt(cards().map((c) => c.getBoundingClientRect()), drag.x, drag.y);
    rolling = requestAnimationFrame(roll);
  }
  let from = { x: 0, y: 0 };
  function down(e: PointerEvent, p: Page): void {
    if (e.button || (e.target as HTMLElement).closest("input, .gap")) return;
    if (held(e, "sheets-pick-run")) {
      const a = Math.max(0, on);
      const b = pages.indexOf(p);
      // The one it ran from stays the one it runs from.
      picks = [...pages.slice(Math.min(a, b), Math.max(a, b) + 1).map((q) => q.id).filter((id) => id !== pages[a]!.id), pages[a]!.id];
      return;
    }
    if (held(e, "sheets-pick-add")) return void (picks = picks.includes(p.id) ? picks.filter((x) => x !== p.id) : [...picks, p.id]);
    if (!picks.includes(p.id)) picks = [p.id];
    from = { x: e.clientX, y: e.clientY };
    drag = { ...from, ids: picks, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent): void {
    if (!drag || (!drag.moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6)) return;
    drag = { ...drag, x: e.clientX, y: e.clientY, moved: true };
    gap = gapAt(cards().map((c) => c.getBoundingClientRect()), e.clientX, e.clientY);
    rolling ||= requestAnimationFrame(roll);
  }
  function up(p: Page): void {
    const d = drag;
    drag = null;
    if (!d) return;
    if (!d.moved) return ((picks = [p.id]), editor.goToSheet(p.id));
    const at = gap?.at;
    gap = null;
    if (at !== undefined) editor.apply((q) => moveSheets(q, d.ids, pages[at]?.id ?? null));
  }
  function copy(): void {
    const left: PlantItem[] = [];
    let made: string[] = [];
    if (!editor.apply((p) => void (made = copySheets(p, picks, left)))) return;
    picks = made;
    void tick().then(() => sight(made[0]!));
    if (left.length) editor.flash(leftOutText(editor.project, left, true));
  }
  function remove(): void {
    const list = pages.filter((p) => picks.includes(p.id));
    if (!list.length) return;
    if (list.length >= pages.length) return editor.flash("A project needs at least one sheet", undefined, { tone: "warning" });
    const n = list.reduce((a, p) => a + itemsOn(p), 0);
    const [what, them] = list.length === 1 ? [`sheet ${list[0]!.number} “${nameOf(list[0]!)}”`, "it"] : [`${list.length} sheets`, "them"];
    if (n && !confirm(`Delete ${what} and the ${n} items on ${them}? (Undo brings ${them} back.)`)) return;
    const rest = pages.filter((p) => !list.includes(p));
    const next = rest.find((p) => p.number > list[0]!.number) ?? rest[rest.length - 1]!;
    if (list.some((p) => p.id === editor.pageId)) editor.goToSheet(next.id);
    if (editor.apply((p) => dropSheets(p, list.map((q) => q.id)))) picks = [next.id];
  }
  let menu: { at: { x: number; y: number }; items: MenuItem[] } | null = $state(null);
  function menuAt(e: MouseEvent, p: Page): void {
    e.preventDefault();
    if (!picks.includes(p.id)) picks = [p.id];
    const i = pages.indexOf(p);
    const n = picks.length > 1 ? ` ${picks.length}` : "";
    menu = {
      at: { x: e.clientX, y: e.clientY },
      items: [
        { label: "New sheet before it", run: () => void put(i) },
        { label: "New sheet after it", run: () => void put(i + 1) },
        { label: "Rename", key: "F2", run: () => rename(p), sep: true },
        { label: `Duplicate${n}`, key: "Ctrl+D", run: copy },
        { label: `Delete${n}`, key: "Delete", run: remove, sep: true },
      ],
    };
  }
  function onkey(e: KeyboardEvent): void {
    if ((e.target as HTMLElement).closest("input")) return;
    const to = cardBy(e.key, on, acrossOf(cards().map((c) => c.getBoundingClientRect())), pages.length);
    if (to !== undefined) {
      picks = [pages[to]!.id];
      sight(pages[to]!.id);
    } else if (e.key === "Enter") {
      if (editor.sheetAsked) void put(on + 1);
      else if (on >= 0) (editor.goToSheet(pages[on]!.id), done());
    } else if (e.key === "F2" && on >= 0) rename(pages[on]!);
    else if (e.key === "Delete") remove();
    else if (e.key.toLowerCase() === "d" && held(e, "sheets-duplicate")) copy();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  function onwheel(e: WheelEvent): void {
    if (!held(e, "sheets-size")) return;
    e.preventDefault();
    sized(size - Math.sign(e.deltaY) * 20);
  }
  onMount(() =>
    void tick().then(() => {
      keys();
      sight(here(), "center");
    }),
  );
  // Asked again with it open already (+ pressed, and it's in a tile): from the sheet being worked on.
  $effect(() => {
    if (!editor.sheetAsked) return;
    untrack(() => {
      picks = [here()];
      sight(here());
      keys();
    });
  });
  const afterNo = $derived(pages[on]?.number ?? pages.length);
</script>

<Modal title="Sheets" store="sheets" width={1180} {onclose}>
  <div class="view">
    <div class="bar">
      {#if naming}
        <p><b>Type its title,</b> then <kbd>Enter</kbd>.</p>
      {:else if editor.sheetAsked}
        <p><b>Where does the new sheet go?</b> Point between two and click, or <kbd>Enter</kbd> for after {afterNo}.</p>
        <button class="primary" onclick={() => void put(on + 1)}>After {afterNo}</button>
      {:else}
        <p>Point between two to put one there. Drag to move, click to go to one.</p>
      {/if}
      <span class="grow"></span>
      <span class="n">{pages.length} sheet{pages.length === 1 ? "" : "s"}{picks.length > 1 ? ` · ${picks.length} picked` : ""}</span>
      <button onclick={() => (done(), editor.showSchedule("sheets"))} title="The same set in rows: type or paste titles">As rows…</button>
      <input type="range" min={SIZES.least} max={SIZES.most} step="10" bind:value={size} aria-label="How big" title="How big (Ctrl+wheel)" />
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div class="flow" class:dragging={drag?.moved} bind:this={box} tabindex="0" role="listbox" aria-label="Every sheet" aria-multiselectable="true" style:grid-template-columns="repeat(auto-fill, minmax({size}px, 1fr))" onkeydown={onkey} {onwheel}>
      {#each pages as p, i (p.id)}
        {@const shot = shots[p.id]}
        <div
          class="card"
          class:on={picks.includes(p.id)}
          class:here={p.id === editor.pageId}
          class:moved={drag?.moved && drag.ids.includes(p.id)}
          class:away-r={gap && gap.at === i}
          class:away-l={gap && gap.at === i + 1}
          role="option"
          tabindex="-1"
          aria-selected={picks.includes(p.id)}
          data-sheet={p.id}
          use:watch={p.id}
          onpointerdown={(e) => down(e, p)}
          onpointermove={move}
          onpointerup={() => up(p)}
          onpointercancel={() => ((drag = null), (gap = null))}
          ondblclick={() => (editor.goToSheet(p.id), done())}
          oncontextmenu={(e) => menuAt(e, p)}
        >
          <div class="paper">
            {#if shot}<svg viewBox="0 0 {SHEET_MM.w} {SHEET_MM.h}" aria-hidden="true"><Sheet project={shot.project} page={shot.page} /></svg>{/if}
            {#if dots.get(p.id)}<span class="dot {dots.get(p.id)}" title="Check has something on it"></span>{/if}
          </div>
          <div class="under">
            <span class="no">{p.number}</span>
            {#if naming === p.id}
              <input
                class="title"
                bind:value={title}
                placeholder="Its title"
                aria-label="Its title"
                data-codes=""
                onkeydown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") named(true);
                  if (e.key === "Escape") named(false);
                }}
                onblur={() => named(true)}
              />
            {:else}
              <span class="t" title={nameOf(p)}>{nameOf(p)}</span>
              {#if p.ga}<span class="kind">layout</span>{/if}
            {/if}
          </div>
          {#if !drag?.moved && !naming}
            {#each [["l", i], ["r", i + 1]] as const as [side, at] (side)}
              <button
                class="gap {side}"
                class:on={gap?.card === i && gap.side === side}
                tabindex="-1"
                onpointerenter={() => (gap = { at, card: i, side })}
                onpointerleave={() => (gap = null)}
                onclick={() => void put(at)}
                aria-label="A new sheet {side === 'l' ? 'before' : 'after'} {p.number}"><i>+</i></button
              >
            {/each}
          {:else if drag?.moved && gap?.card === i}<span class="gap {gap.side} on"></span>{/if}
        </div>
      {/each}
      <button class="end" onclick={() => void put(pages.length)} title="A new sheet at the end"><span>+</span>At the end</button>
    </div>
  </div>
</Modal>
{#if menu}<ContextMenu at={menu.at} items={menu.items} onclose={() => (menu = null)} />{/if}

<style>
  .view {
    display: flex;
    flex-direction: column;
    height: min(760px, calc(100vh - 180px));
    min-height: 260px;
  }
  :global(.docked) .view {
    height: 100%;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 10px;
    padding-bottom: 8px;
  }
  .bar p {
    margin: 0;
    font-size: 13px;
    color: var(--text-2);
  }
  .bar b {
    color: var(--text);
  }
  .grow {
    flex: 1;
  }
  .n {
    font-size: 12px;
    color: var(--text-3);
    white-space: nowrap;
  }
  input[type="range"] {
    width: 110px;
    padding: 0;
  }
  .flow {
    flex: 1;
    min-height: 0;
    overflow: auto;
    display: grid;
    align-content: start;
    /* Room at each side for the place before the first of a row, and after the last. */
    gap: 16px 26px;
    padding: 16px 28px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--desk);
    outline: none;
    user-select: none;
  }
  .flow:focus-visible {
    border-color: var(--accent);
  }
  .card {
    position: relative;
    border-radius: 4px;
    transition: transform 0.12s;
    touch-action: none;
  }
  .dragging .card {
    cursor: grabbing;
  }
  /* The two either side of where it goes stand apart for it. */
  .card.away-l {
    transform: translateX(-8px);
  }
  .card.away-r {
    transform: translateX(8px);
  }
  .card.moved {
    opacity: 0.4;
  }
  .paper {
    position: relative;
    aspect-ratio: 297 / 210;
    background: var(--paper);
    box-shadow: 0 1px 4px var(--shadow);
    border-radius: 2px;
  }
  .card.on .paper {
    outline: 3px solid var(--accent);
    outline-offset: 1px;
  }
  .card:not(.on):hover .paper {
    outline: 2px solid var(--line-strong);
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .dot {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2px solid var(--panel);
  }
  .dot.error {
    background: var(--error);
  }
  .dot.warning {
    background: var(--warn);
  }
  .under {
    display: flex;
    align-items: baseline;
    gap: 6px;
    min-height: 24px;
    padding: 5px 2px 0;
    font-size: 12px;
  }
  .no {
    font-weight: 700;
  }
  .here .no {
    padding: 0 5px;
    border-radius: 8px;
    background: var(--accent);
    color: var(--on-accent);
  }
  .t {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .kind {
    font-size: 10.5px;
    color: var(--text-2);
  }
  input.title {
    flex: 1;
    min-width: 0;
    padding: 1px 5px;
    font-size: 12px;
  }
  .gap {
    position: absolute;
    top: -6px;
    bottom: 20px;
    z-index: 2;
    width: 26px;
    padding: 0;
    border: 0;
    background: none;
    cursor: copy;
  }
  .gap.l {
    left: -26px;
  }
  .gap.r {
    right: -26px;
  }
  .gap::before {
    content: "";
    position: absolute;
    left: 11px;
    top: 4px;
    bottom: 4px;
    width: 4px;
    border-radius: 2px;
    background: var(--accent);
    opacity: 0;
  }
  .gap i {
    position: absolute;
    left: 1px;
    top: calc(50% - 12px);
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
    font-style: normal;
    font-size: 17px;
    line-height: 1;
    opacity: 0;
  }
  .gap.on::before,
  .gap.on i {
    opacity: 1;
  }
  /* Kept midway as they stand apart. */
  .away-r .gap.l {
    left: -34px;
    width: 34px;
  }
  .away-l .gap.r {
    right: -34px;
    width: 34px;
  }
  .away-r .gap.l::before,
  .away-l .gap.r::before {
    left: 15px;
  }
  .away-r .gap.l i,
  .away-l .gap.r i {
    left: 5px;
  }
  .end {
    align-self: start;
    aspect-ratio: 297 / 210;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    border: 2px dashed var(--line-strong);
    border-radius: 4px;
    background: none;
    color: var(--text-2);
  }
  .end span {
    font-size: 24px;
    line-height: 1;
  }
  .end:hover:not(:disabled) {
    border-color: var(--accent);
    color: var(--accent);
  }
</style>
