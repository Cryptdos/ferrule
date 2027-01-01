<script lang="ts">
  /**
   * *Logic…* (v0.9 E863, in place of *Expectations…*, on the user's words of 31 Dec 2026, 13:28 and 13:54): the drawing's logic
   * beside the drawing, read off its wiring, so the two can't drift apart. The sheet that's open has its own lines here, each as
   * blocks. A press on a line's edge marks it right (E864), and it comes back if the wiring makes it something else. A block
   * pressed is lit on the sheet, its contact and the wire either side; what a line works is ringed there while you're on it. What
   * a thing is never on during (E865) is asked of the wiring as it stands, with how it would come about. On or off alone, as
   * Simulate is, and nothing to set up: what's to be put right is put right on the sheet. While Simulate runs it follows it, and
   * works it (E866).
   */
  import { tick, untrack } from "svelte";
  import type { Project } from "../../core/model";
  import { apartSaid, backSaid, happened, lineFor, notHeldShort, otherSaid, termOf, workedOf, type Stand } from "../../core/logicask";
  import { termFor, type Line, type Logic, type Out, type Term } from "../../core/logic";
  import { askNever, changeNever, dropNever, letGo, markRight } from "../../core/logicops";
  import { placed } from "../../core/logicwires";
  import { partTag } from "../../core/tags";
  import { pickGroups } from "../../core/picklist";
  import { things } from "../../core/points";
  import { barColour, swatchCss } from "../../core/wirecolours";
  import { cardOf, cardOfNode, contactSaid, nodeChip, nodeContact, nodeSmall, type LogicCard } from "../logiccards";
  import type { ChainNode } from "../logicchain";
  import { liveOf, stillOf } from "../logiclive";
  import { pieceAt } from "../logiclayout";
  import { asksOf, canOpen, counts, goesInto, litOf, listLogic, listsOf, outSite, pictureOf, placeOf, refsOf, sinceRight, siteOf, standing, stepTo, type Asked, type Chain, type Row, type Scope } from "../logicrows";
  import { blockWidth } from "../logicwidth";
  import { dismiss } from "../dismiss";
  import type { Editor } from "../editor.svelte";
  import type { Simulator } from "../sim.svelte";
  import LogicBlocks from "./LogicBlocks.svelte";
  import LogicChain, { chainWidth, isRelay, type ChainCols } from "./LogicChain.svelte";
  import LogicTip from "./LogicTip.svelte";
  import Modal from "./Modal.svelte";

  let { editor, sim, onclose }: { editor: Editor; sim: Simulator | null; onclose: () => void } = $props();

  // --- What's read, and when ------------------------------------------------------------------------------------------
  let v = $state.raw(untrack(() => listLogic(editor.project)));
  /** A long drawing's read again once the edits pause, what was last read staying in sight till then (v0.9 E862); one that's read at once, at once. */
  $effect(() => {
    const p = editor.project;
    if (untrack(() => v.project === p)) return;
    if (untrack(() => v.took < 40)) return void (v = listLogic(p));
    const later = setTimeout(() => (v = listLogic(p)), 300);
    return () => clearTimeout(later);
  });
  /** Something said of it: in the project, and nothing's read again for it. */
  function say(fn: (p: Project) => void): void {
    const same = v.project === editor.project;
    if (editor.apply(fn) && same) v = listLogic(editor.project, v);
  }

  // --- While Simulate runs (E866) ----------------------------------------------------------------------------------------
  /** Its state, looked at again only as something moves: its clock alone is no change here. */
  let still: { key: string; state: Simulator["state"] } | undefined;
  const moved = $derived.by(() => {
    if (!editor.simulating || !sim) return undefined;
    const key = stillOf(sim.state);
    if (still?.key !== key) still = { key, state: sim.state };
    return still.state;
  });
  const live = $derived(moved && sim ? liveOf(v, sim) : undefined);
  /** What's never to be, and is, as Simulate stands. */
  const come = $derived(new Set(moved && sim ? happened(v.project, sim.circuit, moved).map((n) => n.id) : []));

  // --- What's listed ----------------------------------------------------------------------------------------------------
  // It opens on what's flagged, where anything is (ruled 31 Dec 2026, 18:46); else on the sheet that's open.
  let scope = $state<Scope>(untrack((): Scope => (v.issues.length ? "issues" : "sheet")));
  const here = $derived(editor.page.number);
  const open = $derived(editor.pageId);
  /** What's picked on the sheet, or gone to there from a window; what's lit from a block here is that block's alone. */
  const picked = $derived.by(() => {
    const ids = editor.selection.length ? editor.selection : editor.highlight && !editor.logic.lit ? [editor.highlight] : [];
    const page = ids.length ? v.project.pages.find((p) => p.id === open) : undefined;
    return page && refsOf(v.project, page, ids);
  });
  const lists = $derived(listsOf(v, scope, here, editor.logic.kept, picked));
  const shown = $derived(lists.shown);
  const n = $derived(counts(v, here));
  const unwired = $derived(v.asked.filter((a) => !a.l));

  /** The line you're on. */
  let at = $state("");
  let view: HTMLElement | undefined = $state();
  /** Lines shown in full: each relay in them opened out into what brings it in (20:21). */
  let full: string[] = $state([]);
  const isFull = (l: Line) => full.includes(l.id);

  // --- On a long drawing, a sheet's lines are drawn as they're come to ------------------------------------------------------
  let near: Record<number, true> = $state({});
  const drawn = (i: number, sheet: number) => i < 4 || near[sheet];
  function comes(el: HTMLElement, sheet: number) {
    const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) (near[sheet] = true); }, { root: null, rootMargin: "800px 0px" });
    o.observe(el);
    return { destroy: () => o.disconnect() };
  }
  /** A line brought into sight, its sheet's drawn first. */
  async function into(id: string): Promise<void> {
    const r = v.rows.find((x) => x.l.id === id);
    const s = lists.sheets.find((x) => x.rs.some((q) => q.l.id === id) || x.chains.some((c) => c.rs.some((q) => q.l.id === id)));
    if (r && s) near[s.n] = true;
    await tick();
    const of = s?.chains.find((c) => c.rs.some((q) => q.l.id === id))?.id ?? id;
    view?.querySelector(`[data-line="${CSS.escape(of)}"]`)?.scrollIntoView({ block: "nearest" });
  }

  // --- What's said of them (E864) -------------------------------------------------------------------------------------------
  const isRight = (r: Row) => standing(v, r.l.id).is === "right";
  const setRight = (l: Line, on: boolean) => say((p) => (on ? markRight(p, [l]) : letGo(p, [l.id])));
  /**
   * Every line here not looked at held as it is, or, all of them held, let go again (18:44: "I have no ability to undo it via the
   * UI"): said, with *Undo*. One chain's is the same, those that have changed with it, and says nothing.
   */
  function rightAll(list: Row[], chain = false): void {
    const left = list.filter((r) => (chain ? !isRight(r) : standing(v, r.l.id).is === "none"));
    const held = list.filter(isRight);
    say((p) => (left.length ? markRight(p, left.map((r) => r.l)) : letGo(p, held.map((r) => r.l.id))));
    if (!chain) editor.flash(left.length ? `${left.length} marked right` : `${held.length} no longer marked right`, { label: "Undo", run: () => editor.undo() }, { timed: true });
  }

  // --- Going to things, both ways ---------------------------------------------------------------------------------------------
  /** What was pressed, by its line and its blocks' places: ringed here, and lit on the sheet that's open where any of it's on it. */
  let pressed: { line: string; paths: readonly string[]; here: boolean } | null = $state.raw(null);
  $effect(() => { if (pressed && (editor.selection.length || (pressed.here && !editor.logic.lit))) pressed = null; });
  /**
   * Pressed, a block's contact is lit on the sheet that's open with the wire either side of it, as far as what's next to it in
   * the line; a gate, everything into it (19:16 and 19:17). The sheet's never turned for it: what's on another is lit here by the
   * arrows it goes out and comes back by. `go`, it's been gone to, so it's brought into sight.
   */
  function light(l: Line, paths: readonly string[], go = false): void {
    at = l.id;
    pressed = { line: l.id, paths, here: editor.showLit(litOf(v, l, paths, isFull(l), !!live), go) };
  }
  /** Gone to: its sheet turned to and it brought into sight, lit there as a press lights it. */
  function go(l: Line, paths: readonly string[], id: string | undefined): void {
    const page = id ? v.at.get(id)?.page : undefined;
    if (page && page.id !== open) editor.goToSheet(page.id);
    light(l, paths, true);
  }
  /** A block pressed: lit on the sheet; in Simulate it's worked too, and the sheet's left where it is (20:08). */
  function press(l: Line, path: string, t: Term | undefined): void {
    if (t) live?.press(t);
    light(l, [path]);
  }
  const goLine = (l: Line) => go(l, [], outSite(v, l, open));
  const site = (l: Line, path: string) => siteOf(v, l, path, open, isFull(l), !!live);
  // What the line you're on works, ringed on its sheet for as long as you're on it (19:36: "a constant call back to what the logic is driving towards").
  $effect(() => {
    const l = v.rows.find((r) => r.l.id === at)?.l;
    editor.logic.aim = l ? litOf(v, l, []).parts : [];
  });
  $effect(() => () => {
    editor.logic.clear();
    if (editor.shownOnly) editor.highlight = null;
  });
  // A part picked on the sheet brings its line into sight; the line it was pressed in stays where it is.
  $effect(() => {
    const p = picked;
    if (!p) return;
    untrack(() => {
      const has = (r: Row) => p.has(r.l.out.ref) || placed(r.l.when).some((x) => asksOf(x.term, p));
      if (shown.some((r) => r.l.id === at && has(r))) return;
      const mine = shown.find((r) => p.has(r.l.out.ref)) ?? shown.find(has);
      if (mine) void into(mine.l.id);
    });
  });
  // Check's *Show* (E864): at that line, wherever it's listed.
  $effect(() => {
    const ref = editor.logic.ask;
    if (!ref) return;
    untrack(() => {
      editor.logic.ask = "";
      const r = v.rows.find((x) => x.l.id === (lineFor(v.logic, ref)?.id ?? ref));
      if (!r) return void (scope = "all");
      scope = v.issues.includes(r) ? "issues" : "sheet";
      goLine(r.l);
      void into(r.l.id);
    });
  });

  /** What *Next* steps by, and says (18:47: "I assumed it was going to take me to the next sheet"). */
  const by = $derived(scope === "issues" ? "issue" : scope === "rails" ? "rail" : "sheet");
  const canStep = $derived(!!stepTo(v, scope, here, at, shown, 1));
  async function step(on: 1 | -1): Promise<void> {
    const to = stepTo(v, scope, here, at, shown, on);
    if (!to) return;
    const r = v.rows.find((x) => x.l.id === to.line);
    if (by === "sheet") {
      const page = v.project.pages.find((p) => p.number === to.sheet);
      if (page) editor.goToSheet(page.id);
      at = to.line;
    } else if (r) goLine(r.l);
    await into(at);
  }
  /** To another line: its sheet turned to where that's another, and it's the one you're on. */
  async function toLine(r: Row): Promise<void> {
    goLine(r.l);
    if ((scope === "issues" && !v.issues.includes(r)) || (scope === "rails" && r.l.out.kind !== "rail")) scope = "sheet";
    await into(r.l.id);
  }
  /** Something a line works by itself: lit where it's on this sheet, gone to where it's on another. */
  const work = (l: Line, out: Out): Line => ({ ...l, out });
  function toWork(l: Line, out: Out): void {
    const id = outSite(v, work(l, out), open);
    const away = !!placeOf(v, id, open)?.away;
    if (away) editor.goToSheet(v.at.get(id!)!.page.id);
    at = l.id;
    editor.showLit(litOf(v, work(l, out), []), away);
  }
  const awayAt = (l: Line, out: Out) => { const p = placeOf(v, outSite(v, work(l, out), open), open); return p?.away ? ` ↗${p.page}` : ""; };

  const isKept = (id: string) => editor.logic.kept.includes(id);
  /** Kept at the top whichever sheet's open, or let go (20:08: "a way to 'pickup' a logi"). */
  const keep = (id: string) => { editor.logic.kept = isKept(id) ? editor.logic.kept.filter((x) => x !== id) : [...editor.logic.kept, id]; at = id; };
  function onkey(e: KeyboardEvent): void {
    if ((e.target as HTMLElement).closest("input, button")) return;
    const seq = [...lists.held.flatMap((h) => (h.r ? [h.r] : [])), ...shown.filter((r) => !r.one)];
    const i = seq.findIndex((r) => r.l.id === at);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const to = seq[Math.max(0, Math.min(seq.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))];
      if (!to) return;
      e.preventDefault();
      at = to.l.id;
      void into(at);
    } else if (e.key === "Enter" && i >= 0) {
      e.preventDefault();
      setRight(seq[i]!.l, true);
      at = seq[i + 1]?.l.id ?? at;
      void into(at);
    }
  }

  // --- What a block is, on a card by it (19:00) -----------------------------------------------------------------------------------
  let tip: { card: LogicCard; at: DOMRect } | null = $state.raw(null);
  let tipIn = 0;
  function showTip(card: (() => LogicCard) | null, el?: HTMLElement): void {
    clearTimeout(tipIn);
    if (!card || !el) return void (tip = null);
    // A moment first, so nothing opens on the way past; one open already moves on at once.
    tipIn = window.setTimeout(() => void (el.isConnected && (tip = { card: card(), at: el.getBoundingClientRect() })), tip ? 40 : 260);
  }
  $effect(() => () => clearTimeout(tipIn));
  /** A block's edge: a rail's own colour, a channel's IO colour. */
  const railColour = (ref: string) => { const e = v.project.pages.flatMap((p) => p.elements).find((x) => x.symbol === "rail" && x.params.dist === ref); return (e && swatchCss(barColour(v.project, e))) || "var(--line-strong)"; };
  function colour(t: Term): string {
    if (t.kind === "rail") return railColour(t.ref);
    const m = /^plant:([^:]+):(.+)$/.exec(t.ref);
    return m && v.project.plant.find((p) => p.id === m[1])?.module ? (/^D?O/i.test(m[2]!) ? "var(--warn)" : "var(--accent)") : "var(--line-strong)";
  }
  const tagOf = (id: string) => v.speak.thing(id)?.tag || (v.at.has(id) ? partTag(v.at.get(id)!.e, v.project) : "") || "It";

  // --- *Never on while…* (E865) ----------------------------------------------------------------------------------------------------
  /** A thing being picked: what's never on during for a line, or, before any's wired, what it's about first. */
  let asking = $state<{ line: string; what: boolean; of?: string[]; x: number; y: number } | null>(null);
  let q = $state("");
  /** What it can be about is what the wiring can work: a coil, a lamp, a plant's input, a controller's. */
  const canAsk = (ref: string) => (asking?.of ? asking.of.includes(ref) : asking?.what ? workedOf(v.project, { ref, on: true })?.ref === ref : ref !== asking?.line && !!termFor(v.project, ref));
  const railPicks = $derived(asking && !asking.what ? v.rows.filter((r) => r.l.out.kind === "rail" && r.l.id !== asking!.line).map((r) => ({ ref: r.l.out.ref, text: `${v.speak.out(r.l.out).main} live` })).filter((r) => r.text.toLowerCase().includes(q.toLowerCase())) : []);
  const groups = $derived(asking ? pickGroups(things(v.project).filter((t) => canAsk(t.ref)), q) : []);
  /** Asked of a line; of one of several a chain works, or of anything, that's picked first. */
  function ask(line: string, el: HTMLElement, of?: string[]): void {
    const b = el.getBoundingClientRect();
    q = "";
    asking = { line, what: !line, ...(of ? { of } : {}), x: Math.max(8, Math.min(b.left, window.innerWidth - 330)), y: Math.min(b.bottom + 4, window.innerHeight - 330) };
  }
  const focused = (el: HTMLInputElement) => { requestAnimationFrame(() => el.focus()); };
  function take(ref: string): void {
    const a = asking;
    asking = null;
    if (!a) return;
    // What it's about, then what it's never on during.
    if (a.what) return void setTimeout(() => ((q = ""), (asking = { line: ref, what: false, x: a.x, y: a.y })));
    const t = termFor(v.project, ref);
    if (t) say((p) => void askNever(p, a.line, [{ ref, on: true, ...(t.at ? { at: t.at } : {}) }]));
  }
  /** What it's asked against, the other way about: in, or out; a switch, in its next position. */
  const turn = (a: Asked) => say((p) => changeNever(p, a.n.id, { while: a.n.while.map((w) => { const t = termOf(p, w); return t?.at ? { ...w, on: true, at: [((t.at[0] ?? 0) + 1) % v.by.positions(w.ref)] } : { ...w, on: !w.on }; }) }));
  const nameOf = (ref: string) => v.speak.out({ ref, kind: "plant" }).main;

  // --- Chains: what works by one thing alone (18:44) ---------------------------------------------------------------------------------
  /** A chain's line for one of its things: what it works, or the first the cause works by itself. */
  const lineIn = (c: Chain, k: ChainNode) => (c.rs.find((r) => r.l.id === k.id) ?? c.rs.find((r) => !(r.l.when as Term).via?.length) ?? c.rs[0]!).l;
  const nodeSite = (c: Chain, k: ChainNode) => { const l = lineIn(c, k); return k.out ? outSite(v, l, open) : site(l, "0"); };
  const nodeAt = (c: Chain, k: ChainNode) => placeOf(v, nodeSite(c, k), open);
  const goNode = (c: Chain, k: ChainNode) => go(lineIn(c, k), k.out ? [] : ["0"], nodeSite(c, k));
  const nodeRung = (c: Chain, k: ChainNode) => (!!pressed && pressed.line === lineIn(c, k).id && (k.out ? !pressed.paths.length : pressed.paths.length > 0)) || (k.out ? !!picked?.has(k.id) : asksOf(c.t.cause, picked));
  /** Their columns, each as wide as the longest in it needs (19:13), so nothing's cut and they're in line down the sheet. */
  function colsOf(chains: Chain[]): ChainCols {
    const c: ChainCols = { cause: 120, relay: 0, works: 120, least: 0 };
    for (const ch of chains)
      for (const k of ch.nodes) {
        const col = k.depth === 0 ? "cause" : isRelay(k) ? "relay" : "works";
        if (col === "relay") c.least = 1;
        c[col] = Math.max(c[col], blockWidth(nodeChip(v, ch.t.cause, k), nodeSmall(v, ch.t.cause, k), nodeAt(ch, k)));
      }
    return c;
  }
  /** Which blocks are the way round one that isn't held: what it's still on with. */
  const roundBy = (bad: Asked[]) => (t: Term) => !t.missing && bad.some((a) => a.stand && !a.stand.ok && !a.stand.blind && v.speak.odd(a.stand.how).some((x) => x.ref === t.ref && (x.at ? x.at.some((p) => t.at?.includes(p)) : x.on === t.on)));
  const without = (x: Logic | undefined, path: string) => (x ? placed(pieceAt(x, path)!, path).map((p) => p.path) : []);
</script>

{#snippet edge(is: Stand["is"], set: () => void)}
  <!-- Its edge (ruled 31 Dec 2026, 19:13, as an unread email's): blue till it's gone through, green once it's marked right; a press again lets it go. -->
  <button class="edge e-{is}" aria-pressed={is === "right"} aria-label="Right" onclick={set} title={is === "right" ? "Marked right: press to let it go" : is === "changed" ? "Changed since you marked it right: press to mark it right as it is now" : "Mark it right: it comes back if the wiring makes it something else. Enter marks the line you're on, and goes to the next"}></button>
{/snippet}

{#snippet allOf(rs: Row[])}
  {@const held = rs.length > 0 && rs.every(isRight)}
  {#if held || rs.some((r) => standing(v, r.l.id).is === "none")}<button class="all" class:on={held} aria-pressed={held} onclick={() => rightAll(rs)} title={held ? "Every line here is marked right: press to let them all go" : "Mark every line here not looked at yet right, as it is"}>{held ? "✓ All right" : "All right"}</button>{/if}
{/snippet}

{#snippet star(id: string)}
  <button class="link star" class:on={isKept(id)} aria-pressed={isKept(id)} onclick={() => keep(id)} title={isKept(id) ? "Let it go from the top" : "Keep it at the top, whichever sheet you go to"} aria-label="Keep it at the top">{isKept(id) ? "★" : "☆"}</button>
{/snippet}

{#snippet never(a: Asked, line: string)}
  <span>{#if a.n.ref !== line}{nameOf(a.n.ref)}{" "}{/if}<button class="link" onclick={() => say((p) => changeNever(p, a.n.id, { always: !a.n.always }))} title="Press for the other: never on, always on">{a.n.ref === line ? (a.n.always ? "Always on" : "Never on") : a.n.always ? "always on" : "never on"}</button> while {#if a.during}<button class="link" onclick={() => turn(a)} title="Press for the other way about">{v.speak.whole(a.during)}</button>{:else}something that's gone{/if}</span>{#if a.n.why}<small class="why">{a.n.why}</small>{/if}
{/snippet}
{#snippet takeAway(a: Asked)}
  <button class="x" onclick={() => say((p) => dropNever(p, a.n.id))} title="Take it away" aria-label="Take it away">×</button>
{/snippet}

{#snippet card(r: Row)}
  {@const l = r.l}
  {@const o = v.speak.out(l.out)}
  {@const st = standing(v, l.id)}
  {@const mine = v.asked.filter((a) => a.l?.id === l.id)}
  {@const seen = pictureOf(v, l, isFull(l), !!live)}
  {@const isOn = live?.on(l.out)}
  {@const what = l.out.kind === "relay" ? "relay" : l.out.kind === "timer" ? "timer" : ""}
  {@const on = goesInto(v, l)}
  {@const since = st.is === "changed" ? sinceRight(st.was, l.when) : undefined}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <section class="line" class:at={at === l.id} class:rung={picked?.has(l.out.ref)} data-line={l.id} onpointerdown={() => (at = l.id)}>
    {@render edge(st.is, () => setRight(l, st.is !== "right"))}
    <header>
      <button class="link name" onclick={() => light(l, [])} title="Light it on the sheet"><strong>{o.main}</strong>{#if what}{" "}{what}{/if} <span class:label={!!what}>{o.sub}</span>{#if what === "timer"}<small>{v.speak.timing(l.id)}</small>{/if}{#if l.fused?.length}<small>through {l.fused.map(tagOf).join(" and ")}</small>{:else if l.out.kind === "rail" && !l.straight && !l.other}<small>fed nowhere else</small>{/if}{#if l.holds}<small>keeps itself in</small>{/if}</button>
      {#if r.sheet}<button class="link go" class:away={r.sheet !== here} onclick={() => goLine(l)} title="Go to it, on sheet {r.sheet}" aria-label="Go to it">↗{r.sheet !== here ? ` ${r.sheet}` : ""}</button>{/if}
      {#if live}
        <span class="now" class:on={isOn}>{isOn ? "On" : "Off"}{live.flagOf(l.out.ref) ? ", flagged" : live.tested(l) ? ", lamp test" : ""}</span>
        {#each live.open(l) as x (x.id)}<button class="link shut" onclick={() => sim?.operate(x.id)} title="Everything it asks for is so. Press to close this">{x.tag} is open</button>{/each}
      {/if}
      <span class="grow"></span>
      <!-- Where it's wanted, so the line's name has all the room till then. -->
      <span class="tools"><button class="link more" onclick={(e) => ask(l.id, e.currentTarget)} title="What it's never to be on during: the wiring's asked, there and then">+ Never on while…</button></span>
      {#if canOpen(v, l)}<button class="link more" class:on={isFull(l)} aria-pressed={isFull(l)} onclick={() => (full = isFull(l) ? full.filter((x) => x !== l.id) : [...full, l.id])} title={isFull(l) ? "Back to the relays by their tags" : "Each relay in it opened out into what brings it in, all in one"}>In full</button>{/if}
      {@render star(l.id)}
    </header>
    {#if st.is === "changed"}<p class="note changed"><b>Changed since you marked it right{l.when.op === "never" || !st.apart ? "." : ":"}</b> {l.when.op === "never" ? "nothing brings it on now." : st.apart ? `${apartSaid(v.speak, st.apart)}.` : ""}{#each since?.gone ?? [] as t}<s>{v.speak.words([t])}</s>{/each}</p>{/if}
    {#if l.when.op === "never"}
      {#if st.is !== "changed"}<p class="note dead"><b>Nothing brings it on.</b> It's wired, and no way to it from a live rail can close.</p>{/if}
    {:else}
      <div class="pic">
        <LogicBlocks x={seen} chip={v.speak.chip} out={{ main: o.main, sub: "" }} {colour} small={(t) => contactSaid(v, t)} round={live ? undefined : roundBy(mine)} fresh={since?.came} lit={live?.so(seen)} outLit={isOn} holding={live?.holding(seen)} wants={live?.wants} rung={(t, path) => (pressed?.line === l.id && pressed.paths.includes(path)) || asksOf(t, picked)} goes={(t, path) => (t.missing ? undefined : placeOf(v, site(l, path), open))} ongo={(path) => go(l, [path], site(l, path))} ontip={(t, path, el) => showTip(t && (() => cardOf(v, t, open, { l, path, full: isFull(l), plain: !!live }, live?.is(t))), el)} onchip={(t, path) => press(l, path, t)} ongate={(path) => light(l, without(seen, path))} onout={() => light(l, [])} onhover={(t) => (editor.hoverRing = t?.by[0] ?? null)} />
      </div>
    {/if}
    {#if l.straight}<p class="note bad"><b>✗ Wired straight to {v.speak.chip(l.when as Term).main}:</b> nothing switches it.</p>{/if}
    {#if l.other && !l.over}<p class="note bad"><b>✗ Another supply feeds it too,</b> {otherSaid(v.speak, l.other)}.</p>{/if}
    {#if l.back}{@const b = backSaid(v.logic, v.speak, l)}{#if b}<p class="note back"><b>✗ Back-feed.</b> It comes on too with {b.how}: the dashed way in. <b>To stop it:</b> {b.stop}.</p>{/if}{/if}
    {#if l.works.length || on.into.length || on.out.length}
      <p class="with">
        {#if l.works.length}<span>Works: {#each l.works as w, i}{@const k = v.speak.out(w.out)}{i ? ", " : ""}<button class="link" onclick={() => toWork(l, w.out)} title={k.sub}>{w.on ? "" : "not "}{k.main}{awayAt(l, w.out)}</button>{/each}</span>{/if}
        {#each [["Goes into", on.into], ["Keeps out", on.out]] as const as [what, rs]}{#if rs.length}<span>{what}: {#each rs as x, i}{i ? ", " : ""}<button class="link" onclick={() => void toLine(x)} title="To its line">{v.speak.out(x.l.out).main}{x.sheet !== here ? ` ↗${x.sheet}` : ""}</button>{/each}</span>{/if}{/each}
      </p>
    {/if}
    {#each mine as a (a.n.id)}
      <p class="never">
        {@render never(a, l.id)}
        {#if come.has(a.n.id)}<b>✗ It's happened</b>{:else if a.stand?.ok}<b class="ok">✓ held by the wiring</b>{:else if a.stand}<b>✗ {notHeldShort(v.speak, a.n, a.stand)}</b>{/if}
        {@render takeAway(a)}
      </p>
    {/each}
  </section>
{/snippet}

{#snippet chain(c: Chain, cols: ChainCols)}
  {@const st = c.rs.map((r) => standing(v, r.l.id).is)}
  {@const is = st.includes("changed") ? "changed" : st.every((x) => x === "right") ? "right" : "none"}
  <section class="through" data-line={c.id} style:min-width="{chainWidth(c.nodes, cols) + 34}px">
    {@render edge(is, () => rightAll(c.rs, true))}
    <LogicChain nodes={c.nodes} {cols} chip={(k) => nodeChip(v, c.t.cause, k, !!live)} lit={live && ((k) => (k.out ? live.on(k.out) : live.is({ ...c.t.cause, on: k.on })))} contact={(id) => nodeContact(v, id)} rung={(k) => nodeRung(c, k)} small={(k) => nodeSmall(v, c.t.cause, k, !!live)} goes={(k) => nodeAt(c, k)} ongo={(k) => goNode(c, k)} ontip={(k, el) => showTip(k && (() => cardOfNode(v, c.t.cause, k, open, live && ((t) => live.is(t)))), el)} onpress={(k) => (k.out ? light(lineIn(c, k), []) : press(lineIn(c, k), "0", { ...c.t.cause, on: k.on }))} oncontact={(id) => { const r = c.rs.find((x) => (x.l.when as Term).by[0] === id); if (r) light(r.l, ["0"]); }} />
    {#if is === "changed"}<b class="ch">Changed</b>{/if}
    <span class="tools"><button class="link more" onclick={(e) => (c.rs.length > 1 ? ask("", e.currentTarget, c.rs.map((r) => r.l.id)) : ask(c.id, e.currentTarget))} title="What it's never to be on during: the wiring's asked, there and then">+ Never on while…</button></span>
    {@render star(c.id)}
  </section>
{/snippet}

<Modal title="Logic" store="logic" width={620} {onclose}>
  <div class="view" bind:this={view}>
    <div class="bar">
      <div class="seg" role="tablist">
        {#each [["issues", "Issues", "What the wiring does that's never meant, what you've said it shouldn't, and what's changed since you marked it right"], ["sheet", "This sheet", "The sheet that's open"], ["rails", "Rails", "The rails made from others, and what feeds each"], ["all", "All", "Every line, a sheet at a time, and what's asked for before it's wired"]] as const as [s, label, title] (s)}
          <button role="tab" aria-selected={scope === s} class:on={scope === s} class:some={s === "issues" && n.issues > 0} onclick={() => (scope = s)} {title}>{label} <span>{n[s]}</span></button>
        {/each}
      </div>
      <span class="grow"></span>
      <span class="step"><button onclick={() => void step(-1)} disabled={!canStep} title="The {by} before" aria-label="The {by} before">◂</button><button onclick={() => void step(1)} disabled={!canStep} title={by === "sheet" ? "Turn to the next sheet with any logic on it" : `The next ${by}, its sheet turned to`}>Next {by} ▸</button></span>
    </div>
    {#if lists.held.length}
      <!-- What you're working on: there whichever sheet's open. -->
      <div class="held">{#each lists.held as h (h.c ? `c:${h.c.id}` : h.r.l.id)}{#if h.c}<div class="chains">{@render chain(h.c, colsOf([h.c]))}</div>{:else}{@render card(h.r)}{/if}{/each}</div>
    {/if}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div class="list" tabindex="0" role="region" aria-label="The drawing's logic" onkeydown={onkey}>
      {#each lists.sheets as s, i (s.n)}
        {@const ones = s.chains.flatMap((c) => c.rs)}
        <h3><span class="n">{s.n || "–"}</span> {s.title}{s.rs.length ? "" : ": straight through"}<span class="grow"></span>{#if s.rs.length !== 1}{@render allOf(s.rs.length ? s.rs : ones)}{/if}</h3>
        {#if drawn(i, s.n)}
          {#each s.rs as r (r.l.id)}{@render card(r)}{/each}
          {#if s.chains.length}
            {@const cols = colsOf(s.chains)}
            {#if s.rs.length}<h3 class="and">Straight through<span class="grow"></span>{@render allOf(ones)}</h3>{/if}
            <!-- One scroll for them all, so they stay in line; each one's edge stays put. -->
            <div class="chains">{#each s.chains as c (c.id)}{@render chain(c, cols)}{/each}</div>
          {/if}
        {:else}<div use:comes={s.n} style:height="{s.rs.length * 90 + s.chains.length * 40}px"></div>{/if}
      {/each}
      {#if lists.elsewhere.length}
        <h3>With what's picked in it, on other sheets</h3>
        {#each lists.elsewhere as r (r.l.id)}{@render card(r)}{/each}
      {/if}
      {#if scope === "all"}
        <h3>Asked for, and not wired yet<span class="grow"></span><button class="link" onclick={(e) => ask("", e.currentTarget)}>+ Ask for something</button></h3>
        {#each unwired as a (a.n.id)}<p class="never pad">{@render never(a, "")}<b class="wait">not wired yet</b>{@render takeAway(a)}</p>
        {:else}<p class="empty">Nothing. Ask here for what must never be on together before you wire it, and it's judged as you do.</p>{/each}
      {/if}
      {#if !shown.length && !(lists.held.length && scope !== "issues")}
        <p class="empty" class:clean={scope === "issues"}>{scope === "issues" ? "✓ No issues." : scope === "rails" ? "No rail's made from another through a contact." : scope === "all" ? "Nothing's worked by anything yet: wire a coil, a lamp or a plant's input to a supply." : "Nothing's worked on this sheet."}{#if scope === "sheet" && canStep}{" "}<button class="link" onclick={() => void step(1)}>Next sheet that has some ▸</button>{/if}</p>
      {/if}
    </div>
  </div>
</Modal>

{#if tip}<LogicTip card={tip.card} at={tip.at} />{/if}

{#if asking}
  <div class="pick" style:left="{asking.x}px" style:top="{asking.y}px" use:dismiss={{ isOpen: () => !!asking, close: () => (asking = null) }}>
    <p class="askfor">{asking.what ? "What's it about?" : `${nameOf(asking.line)} is never on while…`}</p>
    <input bind:value={q} placeholder="A tag, a name, a point…" use:focused onkeydown={(e) => { if (e.key === "Escape") (e.stopPropagation(), (asking = null)); if (e.key === "Enter") { const first = railPicks[0]?.ref ?? groups[0]?.lines[0]?.ref; if (first) take(first); } }} />
    <div class="opts">
      {#each railPicks as r (r.ref)}<button onclick={() => take(r.ref)}>{r.text}</button>{/each}
      {#each groups as g (g.kind)}<h4>{g.heading}</h4>{#each g.lines as o (o.ref)}<button onclick={() => take(o.ref)}>{o.text}</button>{/each}{/each}
      {#if !railPicks.length && !groups.length}<p class="none">Nothing matches.</p>{/if}
    </div>
  </div>
{/if}

<style>
  .view {
    display: flex;
    flex-direction: column;
    height: min(720px, calc(100vh - 170px));
    min-height: 260px;
  }
  :global(.docked) .view {
    height: 100%;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 0 8px;
  }
  .seg {
    display: inline-flex;
    border: 1px solid var(--line-strong);
    border-radius: 4px;
    overflow: hidden;
  }
  .seg button {
    border: 0;
    border-radius: 0;
    padding: 4px 10px;
    white-space: nowrap;
  }
  .seg button + button {
    border-left: 1px solid var(--line-strong);
  }
  .seg button.on {
    background: var(--picked);
    color: var(--on-picked);
    font-weight: 600;
  }
  .seg span {
    color: var(--text-3);
    font-weight: 400;
  }
  .seg button.some span {
    padding: 0 6px;
    border-radius: 8px;
    background: var(--error-bg);
    color: var(--error);
    font-weight: 600;
  }
  .step {
    display: inline-flex;
    gap: 4px;
    white-space: nowrap;
  }
  .step button:first-child {
    padding: 4px 7px;
  }
  .grow {
    flex: 1;
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 6px;
    outline: none;
  }
  .list:focus-visible {
    border-color: var(--accent);
  }
  h3 {
    position: sticky;
    top: 0;
    z-index: 3;
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    padding: 3px 10px;
    min-height: 27px;
    font-size: 12.5px;
    background: var(--raised);
    border-bottom: 1px solid var(--line);
  }
  h3 .n {
    color: var(--text-3);
    font-weight: 400;
  }
  h3.and {
    position: static;
    padding-left: 22px;
    background: none;
    color: var(--text-2);
  }
  .line {
    position: relative;
    padding: 5px 10px 6px 22px;
    border-bottom: 1px solid var(--line);
  }
  .line.at {
    background: color-mix(in srgb, var(--picked) 45%, transparent);
  }
  .line.rung {
    box-shadow: inset 0 0 0 2px var(--accent);
  }
  /* A line's edge: a bar till it's gone through, wider under the pointer, so it's easy to press. */
  .edge {
    position: absolute;
    z-index: 2;
    left: 0;
    top: 0;
    bottom: 0;
    width: 16px;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: none;
    color: var(--on-accent);
    font-size: 11px;
    font-weight: 700;
  }
  .edge::before {
    content: "";
    position: absolute;
    inset: 0 auto 0 0;
    width: 4px;
    background: var(--accent);
    transition: width 0.08s;
  }
  .edge::after {
    content: "✓";
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    opacity: 0;
  }
  .edge.e-right::before {
    background: var(--good);
  }
  .edge.e-changed::before {
    background: var(--warn);
  }
  .edge:hover::before,
  .edge:focus-visible::before {
    width: 16px;
  }
  .edge:hover::after,
  .edge:focus-visible::after {
    opacity: 1;
  }
  .line header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }
  .link {
    border: 0;
    background: none;
    padding: 0;
    color: inherit;
    font-size: inherit;
    text-align: left;
  }
  .link:hover {
    text-decoration: underline;
  }
  .name {
    flex: 0 1 auto;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .name strong {
    font-size: 13px;
  }
  .name small {
    margin-left: 8px;
    color: var(--text-3);
    font-size: 11px;
  }
  .name span {
    color: var(--text-2);
  }
  /* A coil's own label, after its tag. */
  .name .label {
    margin-left: 6px;
    color: var(--text-3);
    font-size: 11.5px;
  }
  .go {
    flex: none;
    color: var(--accent);
    font-size: 12px;
    opacity: 0;
  }
  .line:hover .go,
  .go.away,
  .go:focus-visible {
    opacity: 1;
  }
  .go.away {
    color: var(--text-3);
  }
  /* What it works, as the sheet has it, in Simulate's own blue. */
  .now {
    flex: none;
    padding: 1px 7px;
    border: 1px solid var(--line);
    border-radius: 9px;
    color: var(--text-3);
    font-size: 11.5px;
  }
  .now.on {
    background: color-mix(in srgb, var(--sim-pin-edge) 24%, var(--panel));
    color: var(--text);
    font-weight: 600;
  }
  .shut {
    flex: none;
    color: var(--warn);
    font-size: 11.5px;
    text-decoration: underline dotted;
  }
  .star {
    flex: none;
    width: 18px;
    color: var(--text-3);
    font-size: 14px;
    line-height: 1;
    text-align: center;
    opacity: 0;
  }
  .line:hover .star,
  .line.at .star,
  .through:hover .star,
  .star.on,
  .star:focus-visible {
    opacity: 1;
  }
  .star:hover {
    text-decoration: none;
  }
  .star.on,
  .star:hover {
    color: var(--accent);
  }
  /* Where they're wanted: on the line you're on, or under the pointer. */
  .tools {
    display: none;
  }
  .line:hover .tools,
  .line.at .tools,
  .through:hover .tools,
  .tools:focus-within {
    display: contents;
  }
  .more {
    flex: none;
    font-size: 11.5px;
    color: var(--text-3);
  }
  .more.on {
    color: var(--accent);
    font-weight: 600;
  }
  /* Room over and under it for what's ringed; its scroll bar, where it has one, under that. */
  .pic {
    overflow-x: auto;
    overflow-y: hidden;
    padding: 8px 3px 6px;
    margin: -5px 0 -2px -3px;
    scrollbar-width: thin;
  }
  .note,
  .with,
  .never {
    margin: 5px 0 0;
    font-size: 12px;
    line-height: 1.4;
  }
  /* A note's words in the page's own ink, its heading alone in its colour (ruled 31 Dec 2026, 19:14). */
  .note {
    padding: 3px 8px;
    border-radius: 4px;
  }
  .note.back,
  .note.changed {
    background: var(--warn-bg);
  }
  .note.back b,
  .note.changed b {
    color: var(--warn);
  }
  .note.bad {
    background: var(--error-bg);
  }
  .note.bad b {
    color: var(--error);
  }
  .note.dead {
    background: var(--raised);
    color: var(--text-2);
  }
  .note s {
    margin-left: 6px;
  }
  .with {
    color: var(--text-3);
  }
  .with > span {
    margin-right: 12px;
  }
  .with .link {
    color: var(--text-2);
  }
  .never {
    position: relative;
    padding-right: 22px;
  }
  .never.pad {
    margin: 0;
    padding: 8px 30px 8px 10px;
    border-bottom: 1px solid var(--line);
  }
  .never b {
    margin: 0 4px 0 8px;
    color: var(--error);
  }
  /* What was noted of it as an expectation, before 0.9.187. */
  .never .why {
    margin-left: 8px;
    color: var(--text-3);
    font-size: 11px;
  }
  .never .ok {
    color: var(--good);
  }
  .never .wait {
    color: var(--warn);
  }
  .never .link {
    text-decoration: underline dotted;
  }
  .never .x {
    position: absolute;
    right: 0;
    top: -3px;
    width: 20px;
    height: 20px;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: none;
    color: var(--error);
    font-size: 16px;
    font-weight: 700;
    line-height: 1;
  }
  .never.pad .x {
    right: 8px;
    top: 7px;
  }
  .never .x:hover {
    background: var(--error-bg);
  }
  .held {
    flex: none;
    max-height: 48%;
    overflow: auto;
    margin-bottom: 6px;
    border: 1px solid var(--accent);
    border-radius: 6px;
    scrollbar-width: thin;
  }
  .held .line:last-child,
  .held .through:last-child {
    border-bottom: 0;
  }
  .chains {
    overflow-x: auto;
    scrollbar-width: thin;
  }
  .through {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    padding: 7px 12px 7px 0;
    border-bottom: 1px solid var(--line);
  }
  /* A chain's edge and its star in sight however far along it's scrolled. */
  .through .edge {
    position: sticky;
    flex: none;
    align-self: stretch;
    margin: -7px 6px -7px 0;
    background: var(--panel);
  }
  .through .star {
    position: sticky;
    right: 4px;
    margin-left: auto;
    align-self: stretch;
    background: var(--panel);
  }
  .through .more {
    position: sticky;
    right: 26px;
    margin-left: auto;
    padding: 0 6px;
    background: var(--panel);
  }
  .through .ch {
    margin-left: 10px;
    color: var(--warn);
    font-size: 11px;
  }
  .all {
    height: 20px;
    padding: 0 7px;
    font-size: 11.5px;
    color: var(--text-2);
  }
  .all.on {
    background: var(--good-bg);
    border-color: var(--good);
    color: var(--good);
    font-weight: 600;
  }
  .empty {
    padding: 16px;
    color: var(--text-3);
    font-size: 12.5px;
  }
  .empty .link {
    color: var(--accent);
  }
  .empty.clean {
    color: var(--good);
    font-size: 14px;
    font-weight: 600;
  }
  .pick {
    position: fixed;
    z-index: var(--z-popup);
    width: 320px;
    padding: 6px;
    border: 1px solid var(--line-strong);
    border-radius: 6px;
    background: var(--panel);
    box-shadow: 0 6px 24px var(--shadow);
  }
  .pick input {
    width: 100%;
  }
  .askfor {
    margin: 2px 4px 6px;
    font-size: 12px;
    font-weight: 600;
  }
  .opts {
    max-height: 260px;
    overflow: auto;
    margin-top: 4px;
  }
  .opts h4 {
    margin: 6px 4px 2px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-3);
  }
  .opts button {
    display: block;
    width: 100%;
    border: 0;
    background: none;
    padding: 4px 6px;
    text-align: left;
    font-size: 12.5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .opts button:hover {
    background: var(--hover);
  }
  .opts .none {
    margin: 6px 4px;
    font-size: 12px;
    color: var(--text-3);
  }
</style>
