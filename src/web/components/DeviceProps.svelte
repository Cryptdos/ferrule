<script lang="ts">
  import { CONNECTIONS, MODELS_3D, MOUNTINGS, MOUNTING_NAMES, TERMINAL_COLOURS, hasFront, noShaft, terminalColourStart } from "../../core/devices";
  import { TERMINAL_KINDS, TERMINAL_KIND_SHORT, levelKinds, levelName, levelsOf } from "../../core/strips";
  import type { Snippet } from "svelte";
  import { deviceChips, goesThrough, kindDrives, kindSection, type Drive } from "../../core/drives";
  import { positionCode } from "../../core/symbols";
  import DigitalInputs from "./DigitalInputs.svelte";
  import PositionsGrid from "./PositionsGrid.svelte";
  import type { DrivenField } from "../../core/devices";
  import { EARTH_BAR_THREADS } from "../../core/model";
  import type { DeviceComms } from "../../core/addresses";
  /**
   * A device's Properties in Design's Devices view (v0.5 A70): the device the picked row has, a device picked
   * in the Devices window's Project tab, or one picked in its Library tab. This is where a device is edited,
   * in the place it lives (v0.8 E114): a project's device in the project, a library device in the library.
   * Editing one never changes the other; they're brought together only by a sync, from the Devices window.
   */
  import { ANGLE_STEP, SELECTOR_ANGLES, SUITS, clockText, gaSizes, layoutRules, suitsFirst, suitsGrouped, usualHandleAngles } from "../../core/ga";
  import { rowsUsing, type DeviceRow } from "../../core/devicerows";
  import { BUTTON_COLOURS, deviceSays, editGives, editTakes, everyCap, type ChannelCaps, type ChannelCapsSet, type DeviceEntry, type DeviceTerminal, type ProjectDevice, type Takes } from "../../core/devices";
  import { usualProud } from "../../core/panel3d";
  import { PAN_HOLES, PAN_START, PAN_WAYS, panRailLength, panSize, panSlot, parsePan, type PanSpec } from "../../core/pan";
  import { LAMP_COLOURS } from "../../core/symbols";
  import { DRIVEN_NAMED, OUTPUT_TYPES, PORT_KINDS, READ_NAMED, type OutputType, type PortKind } from "../../core/model";
  import { universalChannels } from "../../core/design";
  import { updateProjectDevice } from "../../core/ops";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import { smallPicture } from "../pictures";

  /** `pick`: the Devices window's own pick (v0.8 E246: it never moves Design's); else Design's picked row or device. */
  /**
   * `where`: where it's kept, as its page's quiet line says it (v0.8 E290); `actions`: the page's buttons, at the
   * heading's right; `usedBlock`: its *Used by* block. The Devices window gives all three.
   */
  let { editor, rows, pick, where, actions, usedBlock }: { editor: Editor; rows: DeviceRow[]; pick?: { device?: string; libDevice?: string }; where?: string; actions?: Snippet; usedBlock?: Snippet } = $props();

  /** One just made (v0.9 E225): its name picked, ready to type over. */
  function named(node: HTMLInputElement, just: boolean) {
    if (!just) return;
    editor.deviceToName = "";
    setTimeout(() => (node.focus(), node.select()));
  }
  const at = $derived(pick ?? editor.designPick);

  const row = $derived(!pick && editor.designPick.row ? rows.find((r) => r.key === editor.designPick.row) : undefined);
  /** A library device picked in the Devices window: edited in the library. */
  const lib = $derived(at.libDevice ? deviceLibrary.get(at.libDevice) : undefined);
  const own = $derived(row ? row.device : at.device ? editor.project.devices?.find((d) => d.id === at.device) : undefined);
  const dev: ProjectDevice | DeviceEntry | undefined = $derived(lib ?? own);
  const users = $derived(own ? rowsUsing(rows, own.id) : []);

  /** The panel's clearance, a device's own until it has one (v0.9 E142); and a handle's usual size (v0.9 E93). */
  const panelClear = $derived(layoutRules(editor.project).trunkingRoom);
  const usualHandle = $derived(gaSizes(editor.project).handle!);
  /** A clearance typed: empty, the panel's; 0, none. */
  const clearOf = (v: string) => (v.trim() === "" ? undefined : Math.max(0, Number(v) || 0));

  // What its universal channels can be (v0.8 E340, E341): for all of them, or one channel apart.
  let capsFor = $state("");
  const uniNames = $derived(dev ? universalChannels(lib ? null : editor.project, dev) : []);
  const capsShown = $derived.by((): ChannelCaps => {
    const set = dev?.channelCaps;
    return (capsFor ? set?.by?.[capsFor] : undefined) ?? set?.all ?? everyCap();
  });
  function setCap(patch: Partial<ChannelCaps>) {
    const set: ChannelCapsSet = dev?.channelCaps ? $state.snapshot(dev.channelCaps) : { all: everyCap() };
    const cur = { ...capsShown, ...patch };
    if (capsFor) set.by = { ...(set.by ?? {}), [capsFor]: cur };
    else set.all = cur;
    save({ channelCaps: set });
  }
  function tickSignal(list: "ai" | "ao", s: string, on: boolean) {
    const cur = capsShown[list];
    setCap({ [list]: (list === "ai" ? READ_NAMED : DRIVEN_NAMED).filter((x) => (x === s ? on : cur.includes(x))) });
  }
  function sameAsAll() {
    if (!dev?.channelCaps?.by?.[capsFor]) return;
    const set: ChannelCapsSet = $state.snapshot(dev.channelCaps);
    delete set.by![capsFor];
    if (!Object.keys(set.by!).length) delete set.by;
    save({ channelCaps: set });
  }

  let busy = $state("");
  let error = $state("");
  async function run(what: string, fn: () => Promise<void>) {
    busy = what;
    error = "";
    try {
      await fn();
    } catch (e) {
      error = (e as Error).message;
    } finally {
      busy = "";
    }
  }

  type Patch = Partial<Pick<DeviceEntry, "name" | "maker" | "part" | "kind" | "pan" | "w" | "h" | "d" | "va" | "ways" | "takes" | "gives" | "ratingVa" | "efficiency" | "poles" | "ratedA" | "prints" | "notes" | "comms" | "colour" | "cutout" | "levels" | "below" | "conductor" | "connection" | "terminals" | "mounting" | "ownPlate" | "holdsMarker" | "model3d" | "handle" | "angles" | "leverLength" | "style" | "illuminated" | "handleW" | "proud" | "handleH" | "handleColours" | "builtInAux" | "auxBlockD" | "auxBlockPart" | "clearAbove" | "clearBelow" | "channelCaps" | "doType" | "diWets" | "diReads" | "commons" | "doMaxA" | "outMaxA" | DrivenField>>;
  /** One change, where the device lives: the library's device in the library, the project's in the project. */
  function save(patch: Patch) {
    if (lib) {
      const id = lib.id;
      void run("save", async () => {
        // null clears a value in the library (undefined wouldn't be sent).
        // An auxiliary count of 0 is a value (v0.8 E291): a device with none.
        const sent = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === undefined || (v === 0 && k !== "aux" && k !== "auxNc") ? null : v]));
        deviceLibrary.put(await api.devices.update(id, sent as never));
      });
      return;
    }
    const d = own;
    if (!d) return;
    const { notes: _notes, ...rest } = patch;
    editor.apply((p) => updateProjectDevice(p, d.id, rest as Partial<ProjectDevice>));
  }
  const num = (v: string) => Number(v);
  /**
   * A plant device's terminals (v0.8 E267): a row a terminal, as a plant's Terminals window has, never one typed box.
   * A plant given the device takes them in order; a plant never changes them.
   */
  const terms = $derived<DeviceTerminal[]>(dev?.terminals ?? []);
  function setTerms(list: DeviceTerminal[]) {
    save({ terminals: list.length ? list : undefined });
  }
  function setTerm(i: number, patch: Partial<DeviceTerminal>) {
    setTerms(terms.map((t, j) => (j === i ? clean({ ...t, ...patch }) : t)));
  }
  const clean = (t: DeviceTerminal): DeviceTerminal => ({ n: t.shownAs ? "" : t.n.trim(), ...(t.id?.trim() ? { id: t.id.trim() } : {}), ...(t.group?.trim() ? { group: t.group.trim() } : {}), ...(t.shownAs ? { shownAs: t.shownAs } : {}) });
  /** *New terminal*: the next number after the highest. */
  function newTerm() {
    const nums = terms.map((t) => Number(t.n)).filter((n) => Number.isInteger(n) && n > 0);
    setTerms([...terms, { n: String(nums.length ? Math.max(...nums) + 1 : 1) }]);
  }
  const says = $derived.by(() => {
    const s = deviceSays(dev?.kind ?? "", dev?.illuminated === true);
    // A block with a fuse on a level under its upper one is rated too (v0.9 E103).
    return dev?.below?.includes("fuseTerminal") ? { ...s, rated: true } : s;
  });
  /** What it sets on its part (v0.8 E291): poles and ways have their own rows; the rest by block. */
  const drives = $derived(kindDrives(dev?.kind ?? "").filter((d) => d.field !== "poles" && d.field !== "ways"));
  /** Of those, what's electrical (v0.8 E290); the rest go in a block named for the kind. */
  const ELECTRICAL = new Set(["aux", "auxNc", "testPin", "safety"]);
  /** What it takes: a value, with AC, DC or Either beside it, nothing picked to start with (v0.6 E30). */
  /**
   * A kind picked before the voltage is typed (v0.8 E351): held here, shown in its box, and saved with the voltage.
   * Each device starts with none; clearing the voltage clears it, so the box never shows a kind that isn't held.
   */
  let takesKindFirst = $state<Takes["kind"]>(undefined);
  let givesAcFirst = $state<boolean | undefined>(undefined);
  /** *Range* ticked before its highest is typed (v0.8 E370). */
  let rangeFirst = $state(false);
  $effect(() => {
    void dev?.id;
    takesKindFirst = undefined;
    givesAcFirst = undefined;
    rangeFirst = false;
  });
  function setTakes(t: Takes | undefined) {
    save({ takes: t && t.v > 0 ? t : undefined });
  }
  /** Its voltage, or a range's lowest, and its kind, in either order (`editTakes`). Cleared, *Takes* goes. */
  function takesV(v: number) {
    const r = editTakes({ held: dev?.takes, first: takesKindFirst }, { v });
    takesKindFirst = r.first;
    if (!r.held) rangeFirst = false;
    setTakes(r.held);
  }
  function takesKind(kind: Takes["kind"]) {
    const r = editTakes({ held: dev?.takes, first: takesKindFirst }, { kind });
    takesKindFirst = r.first;
    if (r.held) setTakes(r.held);
  }
  function takesTo(to: number) {
    const t = dev?.takes;
    if (!t) return;
    const { to: _t, ...rest } = t;
    setTakes(to > t.v ? { ...rest, to } : rest);
  }
  function takesRange(on: boolean) {
    rangeFirst = on;
    const t = dev?.takes;
    if (on || !t) return;
    const { to: _t, dc, ...rest } = t;
    setTakes({ ...rest, ...(dc ? { dc: { v: dc.v } } : {}) });
  }
  function takesSeparate(on: boolean) {
    const t = dev?.takes;
    if (!t) return;
    const { dc: _d, ...rest } = t;
    setTakes(on ? { ...rest, dc: { v: t.v, ...(t.to ? { to: t.to } : {}) } } : rest);
  }
  function takesDc(v: number, to: number | undefined) {
    const t = dev?.takes;
    if (!t || !(v > 0)) return;
    setTakes({ ...t, dc: { v, ...(to && to > v ? { to } : {}) } });
  }
  /** *Gives*, its voltage and AC or DC, in either order (`editGives`). */
  function editGivesBox(e: { v: number } | { ac: boolean | undefined }) {
    const r = editGives({ held: dev?.gives, first: givesAcFirst }, e);
    givesAcFirst = r.first;
    if (r.held || "v" in e) save({ gives: r.held });
  }

  async function addFiles(e: DeviceEntry, files: File[]) {
    await run("files", async () => {
      let x = e;
      // Made small first (v0.8 E14); a file that isn't a picture is refused with the reason.
      for (const f of files) x = await api.devices.addFile(e.id, await smallPicture(f));
      deviceLibrary.put(x);
    });
  }
  const usedBy = (list: DeviceRow[]) => {
    const tags = list.map((r) => r.tag);
    if (!tags.length) return "not used yet";
    if (tags.length <= 3) return `used by ${tags.slice(0, -1).join(", ")}${tags.length > 1 ? " and " : ""}${tags[tags.length - 1]}`;
    return `used by ${tags.slice(0, 2).join(", ")} and ${tags.length - 2} more`;
  };
</script>

{#if !row && !dev}
  <p class="hint">Pick a row to see its device here. Tick rows, or a whole group, to give them one with <strong>Set picked to…</strong>. Every device, the project's and the library's, is listed in <strong>Devices…</strong>.</p>
{:else if row && !dev}
  <div class="who">
    <strong>{row.tag}</strong>
    <span class="hint">{row.what}</span>
  </div>
  <p class="none">No device yet.</p>
  <p class="hint">Pick one in its row, or make one with <strong>+ Device</strong>: it suits {row.tag} and is given to it. Until it has one, it's drawn and laid out at its generic size, and draws nothing in Simulate.</p>
{:else if dev}
  {@const chips = deviceChips(dev, dev.kind)}
  {@const electrical = drives.filter((d) => ELECTRICAL.has(d.field))}
  {@const kindBlock = drives.filter((d) => !ELECTRICAL.has(d.field))}
  <!-- Its page (v0.8 E290): a heading (its kind, its name, one quiet line, its chips, and what's done to it), then
       headed blocks, two across where there's room. -->
  <div class="dhead">
    <div class="dtitle">
      <div class="dkind">{SUITS.find((k) => k.key === dev.kind)?.label ?? "Anything"}</div>
      <div class="dname">{dev.name}</div>
      <div class="quiet">
        {[dev.maker, dev.part].filter(Boolean).join(" · ") || "No maker or part number"} · {where ?? (lib ? "in the library" : `in this project, ${usedBy(users)}`)} ·
        <span title="Its serial: how this device and its twin in the library (or in a project) are matched, never by name">serial {dev.serial}</span>
      </div>
      <div class="chips">
        {#each chips as c (c.key)}<span class="chip" class:unset={c.unset}>{c.label} <b>{c.text}</b></span>{/each}
        <span class="chip">Size <b>{dev.w} × {dev.h} × {dev.d} mm</b></span>
      </div>
    </div>
    {#if actions}<div class="acts">{@render actions()}</div>{/if}
  </div>
  {#if error}<p class="error">{error}</p>{/if}
  {#key (lib ? "lib:" : "") + dev.id}
    <div class="blocks">
      <section>
        <h4>What it is</h4>
        <label class="row">Name <input value={dev.name} use:named={!lib && editor.deviceToName === dev.id} onchange={(e) => save({ name: e.currentTarget.value })} /></label>
        <label class="row">Maker <input value={dev.maker} placeholder="Maker" onchange={(e) => save({ maker: e.currentTarget.value })} /></label>
        <label class="row">Part number <input value={dev.part} placeholder="Part number" onchange={(e) => save({ part: e.currentTarget.value })} /></label>
        <label class="row">Suits
          <select value={dev.kind} onchange={(e) => save({ kind: e.currentTarget.value })}>
            <option value="">Anything</option>
            <!-- Plant first, after Anything (v0.9 E303); the rest under their headings, alphabetical (v0.9 E45). -->
            {#each suitsFirst() as k (k.key)}<option value={k.key}>{k.label}</option>{/each}
            {#each suitsGrouped() as g (g.group)}<optgroup label={g.group}>{#each g.kinds as k (k.key)}<option value={k.key}>{k.label}</option>{/each}</optgroup>{/each}
          </select>
        </label>
      </section>
      {#if says.takes || says.gives || says.poles || says.rated || says.ways || electrical.length}
        <section>
          <h4>Electrical</h4>
          {#if says.takes}
            {@const tk = dev.takes}
            {@const kind = tk?.kind ?? takesKindFirst}
            {@const range = !!tk?.to || !!tk?.dc?.to || rangeFirst}
            <div class="row" title="What supply it takes. Check warns when it's fed from a supply that gives something else">
              <span>Takes</span>
              <span class="wh">
                {#if tk?.dc}<span class="sub">AC</span>{/if}
                <input class="short" type="number" min="0" step="any" value={tk?.v ?? ""} placeholder={range ? "from" : "–"} aria-label={range ? "From" : "Voltage"} onchange={(e) => takesV(num(e.currentTarget.value))} />
                {#if range}<span class="sub">to</span><input class="short" type="number" min="0" step="any" value={tk?.to ?? ""} placeholder="to" aria-label="To" disabled={!tk} onchange={(e) => takesTo(num(e.currentTarget.value))} />{/if}
                <select value={kind ?? ""} class:amber={!!tk && !tk.kind} aria-label="AC, DC or Either" onchange={(e) => takesKind((e.currentTarget.value || undefined) as Takes["kind"])}>
                  <option value="">V –</option>
                  <option value="ac">V AC</option>
                  <option value="dc">V DC</option>
                  <option value="both">V Either</option>
                </select>
              </span>
            </div>
            {#if tk?.dc}
              {@const dc = tk.dc}
              <div class="row">
                <span></span>
                <span class="wh">
                  <span class="sub">DC</span>
                  <input class="short" type="number" min="0" step="any" value={dc.v} aria-label={range ? "DC from" : "DC voltage"} onchange={(e) => takesDc(num(e.currentTarget.value), dc.to)} />
                  {#if range}<span class="sub">to</span><input class="short" type="number" min="0" step="any" value={dc.to ?? ""} placeholder="to" aria-label="DC to" onchange={(e) => takesDc(dc.v, num(e.currentTarget.value))} />{/if}
                  <span class="sub">V DC</span>
                </span>
              </div>
            {/if}
            <!-- Quiet until wanted (v0.8 E370): most devices take one voltage. -->
            <div class="row ticks">
              <span></span>
              <span class="wh">
                <label title="It takes a range of voltages, from one to another: Check passes it on any supply within it"><input type="checkbox" checked={range} onchange={(e) => takesRange(e.currentTarget.checked)} /> Range</label>
                {#if kind === "both"}<label title="It takes one voltage or range on AC and another on DC"><input type="checkbox" checked={!!tk?.dc} disabled={!tk} onchange={(e) => takesSeparate(e.currentTarget.checked)} /> Separate AC and DC</label>{/if}
              </span>
            </div>
            {#if dev.takes && !dev.takes.kind}<p class="amber-note">Pick AC, DC or Either: until then it isn't checked.</p>{/if}
            <label class="row" title="Its expected draw from its data sheet, which Simulate adds up on the supply that feeds it">Draw <span class="wh"><input class="short" type="number" min="0" step="0.1" value={dev.va ?? ""} placeholder="–" onchange={(e) => save({ va: num(e.currentTarget.value) || 0 })} /> VA</span></label>
          {/if}
          {#if says.gives}
            {@const gac = dev.gives ? dev.gives.ac : givesAcFirst}
            <div class="row" title="What it supplies, for a transformer or a power supply: Check compares it with what its loads take">
              <span>Gives</span>
              <span class="wh">
                <input class="short" type="number" min="0" step="any" value={dev.gives?.v ?? ""} placeholder="–" onchange={(e) => editGivesBox({ v: num(e.currentTarget.value) })} />
                <select value={gac === undefined ? "" : gac ? "ac" : "dc"} class:amber={!!dev.gives && dev.gives.ac === undefined} aria-label="AC or DC" onchange={(e) => editGivesBox({ ac: e.currentTarget.value ? e.currentTarget.value === "ac" : undefined })}>
                  <option value="">V –</option>
                  <option value="ac">V AC</option>
                  <option value="dc">V DC</option>
                </select>
              </span>
            </div>
            {#if dev.gives && dev.gives.ac === undefined}<p class="amber-note">Pick AC or DC: until then it isn't checked.</p>{/if}
            {#if dev.gives}
              <label class="row" title="What it can supply; its load in Simulate turns red over this">Rating <span class="wh"><input class="short" type="number" min="0" step="any" value={dev.ratingVa ?? ""} placeholder="–" onchange={(e) => save({ ratingVa: num(e.currentTarget.value) || 0 })} /> VA</span></label>
              <label class="row" title="What it gives out of what it takes in: its load passes up to what feeds it divided by this">Efficiency <span class="wh"><input class="short" type="number" min="1" max="100" value={dev.efficiency ? Math.round(dev.efficiency * 100) : ""} placeholder="85" onchange={(e) => save({ efficiency: num(e.currentTarget.value) / 100 || 0 })} /> %</span></label>
            {/if}
          {/if}
          {#if says.poles}
            {@const drawn = ["mcb", "isolator", "fuse", "pushbutton", "selector"].includes(dev.kind)}
            <label class="row" title={drawn ? "How many poles it has: its part is greyed at this, and Check says where it's drawn with another (Take the device's, in its Properties)" : "How many poles (changeover contacts) it has. Draft numbers a relay's terminals; only Check reads this, warning when its contacts use more"}>Poles <span class="wh"><input class="short" type="number" min="0" step="1" value={dev.poles ?? ""} placeholder="–" onchange={(e) => save({ poles: Math.floor(num(e.currentTarget.value) || 0) })} /></span></label>
          {/if}
          {#if says.rated}
            <!-- A protective or switching device's rated current (v0.8 E107); what prints with it is under Size and print. -->
            <label class="row" title="Its rated current, which Simulate reads the load through it against: over it is a warning, in amber. The part prints it in place of what's typed on it">Rated current <span class="wh"><input class="short" type="number" min="0" step="any" value={dev.ratedA ?? ""} placeholder="–" onchange={(e) => save({ ratedA: num(e.currentTarget.value) || 0 })} /> A</span></label>
          {/if}
          {#if says.ways}
            <label class="row" title={dev.kind === "block" ? "How many wires it takes. Each wire drawn onto a distribution block needs a way, and Check warns when the block's device has fewer" : "How many ways or terminals it has: its part is greyed at this, and Check says where it's drawn with another (Take the device's)"}>{dev.kind === "connBlock" ? "Terminals" : "Ways"} <span class="wh"><input class="short" type="number" min="0" step="1" value={dev.ways ?? ""} placeholder="–" onchange={(e) => save({ ways: Math.floor(num(e.currentTarget.value) || 0) })} /></span></label>
          {/if}
          {#each electrical as d (d.field)}{@render drive(d)}{/each}
        </section>
      {/if}
      <section>
        <h4>Size and print</h4>
        <div class="row" title="Width × height as seen on the backplate (along the rail × up the panel), and depth, from the datasheet's dimensions">
          <span>{hasFront(dev) ? "Body W × H × D" : "W × H × D"}</span>
          <span class="wh">
            <input class="mm" type="number" min="1" step="0.1" value={dev.w} onchange={(e) => num(e.currentTarget.value) > 0 && save({ w: num(e.currentTarget.value) })} /> ×
            <input class="mm" type="number" min="1" step="0.1" value={dev.h} onchange={(e) => num(e.currentTarget.value) > 0 && save({ h: num(e.currentTarget.value) })} /> ×
            <input class="mm" type="number" min="0" step="0.1" value={dev.d} onchange={(e) => save({ d: num(e.currentTarget.value) || 0 })} /> mm
          </span>
        </div>
        {#if dev.kind === "endClamp"}
          <!-- An end clamp that holds the strip's marker (v0.9 E179): the tag is drawn on it, and no carrier's needed. -->
          <label class="row check" title="Ticked: the clamp holds the strip's own marker, so its tag is drawn on it, counted with the terminal markers, and no marker carrier is needed">
            <input type="checkbox" checked={dev.holdsMarker === true} onchange={(e) => save({ holdsMarker: e.currentTarget.checked || undefined })} /> Holds the strip's marker
          </label>
        {/if}
        {#if says.terminal}
          <!-- A terminal's levels and conductor size (v0.8 E316): a block of two or three takes that many terminals that follow each other. -->
          <label class="row" title="How many terminals one block takes, one above the other: two or three take that many terminals that follow each other on its strip, upper first; one left over leaves a level spare, and Check says so">Levels
            <select value={String(dev.levels ?? 1)} onchange={(e) => save({ levels: Number(e.currentTarget.value) })}>
              <option value="1">1</option><option value="2">2</option><option value="3">3</option>
            </select>
          </label>
          {#if levelsOf(dev) > 1 && TERMINAL_KINDS.includes(dev.kind)}
            <!-- Each level's kind (v0.9 E103): its upper one's is what it suits; a terminal on a level must be its kind. -->
            {@const kinds = levelKinds(dev)}
            {#each kinds as k, n (n)}
              <label class="row" title={n ? "What the terminal on this level must be: a feed-through under a fuse or a disconnect, say" : "Its upper level: what it suits"}>{levelName(kinds.length, n)} level
                <select value={k} onchange={(e) => { const v = e.currentTarget.value; const under = kinds.slice(1); save(n ? { below: under.map((x, i) => (i === n - 1 ? v : x)) } : { kind: v, below: under }); }}>
                  {#each TERMINAL_KINDS as t (t)}<option value={t}>{TERMINAL_KIND_SHORT[t]}</option>{/each}
                </select>
              </label>
            {/each}
          {/if}
          <label class="row" title="The largest conductor it takes, from the datasheet">Conductor size <span class="wh"><input class="short" type="number" min="0" step="any" value={dev.conductor ?? ""} placeholder="–" onchange={(e) => save({ conductor: num(e.currentTarget.value) || 0 })} /> mm²</span></label>
          <!-- How it clamps (v0.9 E74): named on the pick list and the bill; Check warns with none. -->
          <label class="row" title="How it clamps its conductors: named on the strip's pick list and the bill of materials, so the right part is picked; Check warns where it isn't set">Connection
            <select value={dev.connection ?? ""} onchange={(e) => save({ connection: (e.currentTarget.value || undefined) as DeviceEntry["connection"] })}>
              <option value="">Not set</option>
              {#each CONNECTIONS as c (c.value)}<option value={c.value}>{c.label}</option>{/each}
            </select>
          </label>
          {#if TERMINAL_KINDS.includes(dev.kind) && dev.kind !== "earthTerminal"}
            <!-- Its colour (v0.9 E273): beige to start, a fuse terminal black (E283); in 3D, on its layout, on the pick
                 list and its strip's lines. An earth terminal is green and yellow, with none to set. -->
            <label class="row" title="Its colour as it's made: shown in 3D, on the layout and in the build pack, so the builder picks up the right one. Ferrule doesn't choose it or check it">Colour
              <select value={dev.colour ?? terminalColourStart(dev.kind)} onchange={(e) => save({ colour: e.currentTarget.value })}>
                {#each TERMINAL_COLOURS as c (c.code)}<option value={c.code}>{c.label}</option>{/each}
              </select>
            </label>
          {/if}
        {/if}
        {#if says.rated}
          <label class="row" title="What else prints with its rated current on the part: a curve, a breaking capacity">Prints <input value={dev.prints ?? ""} placeholder="e.g. type B" onchange={(e) => save({ prints: e.currentTarget.value })} /></label>
        {/if}
        {#if dev.kind === "contactor"}
          <!-- Its auxiliaries built in (v0.9 E276): only its 3D model reads them; its contacts drawn past them go on a block. -->
          <label class="row" title="The auxiliary contacts built into it, as its range and size have them: its body in 3D marks these, and any more drawn on the schematic go on a block on its front">Built-in auxiliaries
            <select value={dev.builtInAux ?? ""} onchange={(e) => save({ builtInAux: (e.currentTarget.value || undefined) as DeviceEntry["builtInAux"] })}>
              <option value="">None</option><option value="no">1 NO (13 14)</option><option value="nc">1 NC (21 22)</option><option value="nonc">1 NO + 1 NC</option>
            </select>
          </label>
          <!-- Its added contact block (v0.9 E276, ruled 22 Dec 2026): a setting of the contactor's, its size and its part. -->
          <label class="row" title="The block on its front for contacts drawn past those built in: how far it stands proud of the contactor, drawn so in 3D and counted in Check's depth test. Empty, 34 mm">Contact block, proud (mm)<input type="number" min="1" step="0.5" value={dev.auxBlockD ?? ""} placeholder="34" onchange={(e) => save({ auxBlockD: num(e.currentTarget.value) || undefined })} /></label>
          <label class="row" title="Its maker's part, so the bill lists the block under the contactor, as it's ordered on its own">Contact block's part<input value={dev.auxBlockPart ?? ""} onchange={(e) => save({ auxBlockPart: e.currentTarget.value.trim() || undefined })} /></label>
        {/if}
      </section>
      {#if usedBlock}
        <section>{@render usedBlock()}</section>
      {/if}
      {#if dev.kind === "assembly"}
        <!-- A pan assembly's make-up (v0.9 E153): its ways, its incomer's place and its bars. Its outer size, typed above,
             follows these until it's another: each maker's surround is its own. -->
        {@const s = dev.pan ?? PAN_START}
        {@const z = panSize(s)}
        {@const setPan = (patch: Partial<PanSpec>) => {
          const next = parsePan({ ...s, ...patch });
          save({ pan: next, ...(dev.w === z.w && dev.h === z.h ? { w: panSize(next).w, h: panSize(next).h, ...(dev.d === z.d ? { d: panSize(next).d } : {}) } : {}) });
        }}
        <section>
          <h4>Pan assembly</h4>
          <label class="row" title="How many ways: 1 at the top left, 2 at the top right, and so on down, odds on the left and evens on the right. Its rails' length comes from these">Ways <input class="short" type="number" min={PAN_WAYS[0]} max={PAN_WAYS[1]} step="1" value={s.ways} onchange={(e) => setPan({ ways: num(e.currentTarget.value) })} /></label>
          <label class="row" title="Poles a way: three (L1, L2, L3) on a three-phase board">Poles a way
            <select value={String(s.poles)} onchange={(e) => setPan({ poles: num(e.currentTarget.value) as 1 | 3 })}><option value="3">3: L1, L2, L3</option><option value="1">1</option></select>
          </label>
          <label class="row" title="The busbar's pitch, from a pole to the next">Pitch
            <select value={String(s.pitch)} onchange={(e) => setPan({ pitch: num(e.currentTarget.value) as 18 | 9 })}><option value="18">18 mm</option><option value="9">9 mm</option></select>
          </label>
          <label class="row" title="What its incomer's place takes: nothing else is placed there">Incomer
            <select value={s.incomer} onchange={(e) => setPan({ incomer: e.currentTarget.value as PanSpec["incomer"] })}><option value="switch">Modular switch disconnector</option><option value="block">Block switch disconnector</option><option value="terminals">Terminal block</option></select>
          </label>
          <label class="row">Incomer's poles
            <select value={String(s.incomerPoles)} onchange={(e) => setPan({ incomerPoles: num(e.currentTarget.value) as 3 | 4 })}><option value="4">4: with the neutral</option><option value="3">3</option></select>
          </label>
          {#each [["nBars", "nHoles", "Neutral bars"], ["eBars", "eHoles", "Earth bars"]] as const as [bars, holes, label] (bars)}
            <label class="row" title="How many: one on its left, or one each side; and the holes in each, which give its length">{label}
              <span class="wh">
                <select value={String(s[bars])} onchange={(e) => setPan({ [bars]: num(e.currentTarget.value) })}><option value="0">None</option><option value="1">1</option><option value="2">2</option></select>
                {#if s[bars]}of <input class="short" type="number" min={PAN_HOLES[0]} max={PAN_HOLES[1]} step="1" value={s[holes]} onchange={(e) => setPan({ [holes]: num(e.currentTarget.value) })} /> holes{/if}
              </span>
            </label>
          {/each}
          <label class="row" title="Its four fixing holes, in from its edges">Fixings in from edges <span class="wh"><input class="short" type="number" min="5" max="100" step="any" value={s.fix} onchange={(e) => setPan({ fix: num(e.currentTarget.value) })} /> mm</span></label>
          <p class="hint">Its rails are {panRailLength(s)} mm, from its ways. Its parts need about {z.w} × {z.h} mm; type the maker's own outer size above.</p>
          {#if dev.w !== z.w || dev.h !== z.h}<button onclick={() => save({ w: z.w, h: z.h })} title="Its outer size from its ways, its incomer's place and its bars">Size from its parts</button>{/if}
        </section>
      {/if}
      {#if kindSection(dev).length}
        <!-- What it sets on its part that isn't electrical (v0.8 E291): a block named for its kind, on every kind's
             page (v0.9 E44: an isolator's handle, every kind's mountings and clearances). -->
        <section>
          <h4>{dev.kind ? (SUITS.find((k) => k.key === dev.kind)?.label.split(/[ (/]/)[0] ?? "Its part") : "Its part"}</h4>
          {#each kindBlock as d (d.field)}{@render drive(d)}{/each}
          {#if dev.kind === "lamp"}
            <!-- A lamp's colour (v0.8 E264, R46). -->
            <label class="row" title="Set, every lamp given this device is this colour, its own colour greyed in Draft and kept under it. Empty, each lamp's own stands">Colour
              <select value={dev.colour ?? ""} onchange={(e) => save({ colour: e.currentTarget.value || undefined })}>
                <option value="">None: each lamp's own</option>
                {#each LAMP_COLOURS as c (c.code)}<option value={c.code}>{c.code} {c.name}</option>{/each}
              </select>
            </label>
          {/if}
          {#if dev.kind === "lamp" || dev.kind === "pushbutton" || dev.kind === "selector"}
            <!-- Its door cut-out (v0.8 E297): set, every door device given it takes it; empty, each one's own or 22.3 round. -->
            <label class="row" title="Set, every door device given this device has this cut-out on the door, in details, the label plates export and Check, read only in Panel. Empty, each one's own stands (22.3 round to start)">Door cut-out
              <input value={dev.cutout ?? ""} placeholder="22.3, or 92 x 92" onchange={(e) => save({ cutout: e.currentTarget.value.trim() || undefined })} />
            </label>
            <!-- Its own legend plate (v0.8 E377): its face is its width and height, its operator at its cut-out's size;
                 its words on its face, and no legend plate made for it. -->
            <label class="row check" title="Ticked: it comes with its own legend plate, its width and height its face. Its words are drawn on its face, nothing is added round it, and no plate is made for it in the export">
              <input type="checkbox" checked={dev.ownPlate === true} onchange={(e) => save({ ownPlate: e.currentTarget.checked || undefined })} /> Has its own legend plate
            </label>
            <div class="row" title="A lamp, push button or selector is a door device by its part">Mounting <span>Door</span></div>
          {:else}
            <!-- Its cut-out (v0.9 E5, E6): any part of it through a door or a side takes it, a meter's, a fan's, an
                 isolator's handle's; empty, none is set (Check says so where it's through a door or a side). -->
            <label class="row" title="Set, a part of it through a door or a side has this cut-out, drawn inside its face and read by the label plates, the pack and Check; for an isolator, its door handle's. Empty, none: Check says so where it's through a door or a side">Cut-out
              <input value={dev.cutout ?? ""} placeholder="22.5, or 92 x 92" onchange={(e) => save({ cutout: e.currentTarget.value.trim() || undefined })} />
            </label>
            <!-- How it can be mounted (v0.9 E3, ticks in place of v0.8 E378's one): a placed part is mounted one of the
                 ways ticked; with more than one, where it's put, or as its Properties set it. -->
            <div class="row" title="DIN rail: placed on a rail, turned on an upright one. Backplate: screwed down where it's put, clear of rails. Door: offered for a door. None ticked: placed as before">
              Mounting
              <span class="ticks">
                {#each MOUNTINGS as m (m)}
                  <label class="check"><input type="checkbox" checked={!!dev.mounting?.includes(m)} onchange={(e) => save({ mounting: MOUNTINGS.filter((x) => (x === m ? e.currentTarget.checked : !!dev.mounting?.includes(x))) })} /> {MOUNTING_NAMES[m]}</label>
                {/each}
              </span>
            </div>
          {/if}
          {#if !(dev.kind === "lamp" || dev.kind === "pushbutton" || dev.kind === "selector")}
            <!-- Its clearances (v0.9 E9): room kept clear above and below it on a layout, for its air; Check's info line
                 names what's fitted there. Until it has its own, the panel's is shown as its (v0.9 E142). -->
            <div class="row" title="Room kept clear above and below it on a layout (a drive's 100 mm, for its air). Check says what's fitted there, an info line. Empty, the panel's own, its Rules of thumb's Room from trunking; 0, none">
              <span>Clear above, below</span>
              <span class="wh">
                <input type="number" min="0" step="5" class="mm" value={dev.clearAbove ?? ""} placeholder={String(panelClear)} aria-label="Clear above, mm" onchange={(e) => save({ clearAbove: clearOf(e.currentTarget.value) })} />
                <input type="number" min="0" step="5" class="mm" value={dev.clearBelow ?? ""} placeholder={String(panelClear)} aria-label="Clear below, mm" onchange={(e) => save({ clearBelow: clearOf(e.currentTarget.value) })} />
                mm{dev.clearAbove === undefined && dev.clearBelow === undefined ? ", the panel's" : ""}
              </span>
            </div>
          {/if}
          {#if goesThrough(dev)}
            <!-- How far it stands in front of the door (v0.9 E127): the 3D view's; its depth under Size and print is behind it. -->
            <label class="row" title="How far it stands in front of the door's face, from its sheet: a 22 mm lamp 13 mm. The 3D view draws it so; its depth, under Size and print, is behind the door. Empty, a usual one for its kind">Stands proud
              <span class="wh"><input class="mm" type="number" min="0.5" step="0.5" value={dev.proud ?? ""} placeholder={String(usualProud(dev))} onchange={(e) => save({ proud: num(e.currentTarget.value) || undefined })} /> mm</span>
            </label>
          {/if}
          {#if dev.kind === "plant"}
            <!-- What it's drawn as in 3D (v0.9 E195): its marks don't say which of these it is. -->
            <label class="row" title="What the 3D view draws it as, where nothing on the drawing says: not set, by its mark or what it gives, else a box its size. The drawings are the same">3D model
              <select value={dev.model3d ?? ""} onchange={(e) => save({ model3d: (e.currentTarget.value || undefined) as DeviceEntry["model3d"] })}>
                <option value="">Not set</option>
                {#each MODELS_3D as [k, name] (k)}<option value={k}>{name}</option>{/each}
              </select>
            </label>
          {/if}
          {#if dev.kind === "netEquipment"}
            <!-- Network equipment's style (v0.9 E282): a switch, or a converter; the 3D view's only. -->
            <label class="row" title="Switch: dark blue, its ports from its data, two abreast. Converter: a dark module its device's width, its terminals green, its lights for its supply, running and each bus, an Ethernet port at its foot where it has one; a narrow one is an expansion module that clips beside one. The 3D view shows which">Style
              <select value={dev.style ?? ""} onchange={(e) => save({ style: (e.currentTarget.value || undefined) as DeviceEntry["style"] })}>
                <option value="">Switch</option><option value="converter">Converter</option>
              </select>
            </label>
          {/if}
          {#if dev.kind === "selector" || dev.kind === "isolator" || dev.kind === "mcb"}
            <!-- Its style (v0.9 E151, E158; a breaker's since E268): how the 3D view shows it; on the drawings it's as it was. -->
            <label class="row" title={dev.kind === "selector" ? "22 mm: a bezel and a knob with a bar grip, its contact blocks behind the door. Cam switch: a square front plate and a lever. The 3D view shows which; its drawing is the same" : dev.kind === "mcb" ? "Modular: on a DIN rail, 18 mm a pole, a toggle a pole. Moulded case: 3 or 4 pole, screwed to the backplate or to a pan and never on a rail, a toggle in the middle of its front and its trip unit under it; made one, it takes a usual size (76 × 130 × 70 mm for 3 poles, 102 wide for 4), typed over as any size. The 3D view shows which; its drawing is the same" : "Rotary: worked by its front handle, or a handle on the door. Modular: on a DIN rail, 18 mm a pole, one toggle across its poles. Block: a moulded case to 250 A, 3 or 4 pole, screwed down (Backplate, under Mounting), a red or black lever on its own front; made one, it takes a usual size (140 × 136 × 96 mm, 3 or 4 pole), typed over as any size. Neither of those is worked through the door. The 3D view shows which"}>Style
              <select value={dev.style ?? ""} onchange={(e) => save({ style: (e.currentTarget.value || undefined) as DeviceEntry["style"] })}>
                <option value="">{dev.kind === "selector" ? "22 mm" : dev.kind === "mcb" ? "Modular" : "Rotary"}</option>
                {#if dev.kind === "selector"}<option value="cam">Cam switch</option>{:else if dev.kind === "mcb"}<option value="mccb">Moulded case</option>{:else}<option value="modular">Modular</option><option value="block">Block</option>{/if}
              </select>
            </label>
            {#if dev.style === "cam"}
              <!-- Its front plate on the door, apart from its body behind it (v0.9 E93). -->
              <div class="row" title="Its front plate on the door. Empty, the 48 mm size's (v0.9 E378); W × H under Size and print are its body's behind the door, 43 × 43 where they're empty">
                <span>Front plate</span>
                <span class="wh">
                  <input class="mm" type="number" min="1" step="0.1" value={dev.handleW ?? ""} placeholder="48" aria-label="Front plate's width, mm" onchange={(e) => save({ handleW: num(e.currentTarget.value) || undefined })} /> ×
                  <input class="mm" type="number" min="1" step="0.1" value={dev.handleH ?? ""} placeholder="48" aria-label="Front plate's height, mm" onchange={(e) => save({ handleH: num(e.currentTarget.value) || undefined })} /> mm
                </span>
              </div>
            {/if}
          {/if}
          {#if dev.kind === "isolator" && dev.style === "block"}
            <!-- A block's lever (v0.9 E271): red to start, or black, as a door isolator's handle colours are set. -->
            <label class="row" title="Its lever's colour in the 3D view. The drawings are line only">Handle colours
              <select value={dev.handleColours ?? ""} onchange={(e) => save({ handleColours: e.currentTarget.value === "black-grey" ? "black-grey" : undefined })}>
                <option value="">Red</option>
                <option value="black-grey">Black</option>
              </select>
            </label>
          {/if}
          {#if dev.kind === "isolator" && !noShaft(dev)}
            <!-- Its door handle (v0.9 E7): rotary, as drawn before, or a lever on its shaft, its arm's length. -->
            <label class="row" title="How it's worked through the door: a rotary grip, or a lever on a shaft, drawn at its length with its swing between off and on, and Check says where its swing crosses another part or a plate">Handle
              <select value={dev.handle ?? "rotary"} onchange={(e) => save({ handle: e.currentTarget.value === "lever" ? "lever" : undefined })}>
                <option value="rotary">Rotary</option>
                <option value="lever">Lever</option>
              </select>
            </label>
            <!-- Its handle on the door has a size of its own (v0.9 E93): W × H × D above is its body's, behind the door. -->
            <div class="row" title="Its handle on the door, its front plate's width and height. Its body, behind the door, is W × H × D under Size and print. Empty, a usual handle's">
              <span>Handle's size</span>
              <span class="wh">
                <input class="mm" type="number" min="1" step="0.1" value={dev.handleW ?? ""} placeholder={String(usualHandle.w)} aria-label="Handle's width, mm" onchange={(e) => save({ handleW: num(e.currentTarget.value) || undefined })} /> ×
                <input class="mm" type="number" min="1" step="0.1" value={dev.handleH ?? ""} placeholder={String(usualHandle.h)} aria-label="Handle's height, mm" onchange={(e) => save({ handleH: num(e.currentTarget.value) || undefined })} /> mm
              </span>
            </div>
            <!-- Its colours (v0.9 E98, in place of v0.9 E39's one *Colour*): the 3D view's; the drawings are line only. -->
            <label class="row" title="Its handle's colours in the 3D view: a door isolator's is red on yellow. The drawings are line only">Handle colours
              <select value={dev.handleColours ?? ""} onchange={(e) => save({ handleColours: e.currentTarget.value === "black-grey" ? "black-grey" : undefined })}>
                <option value="">Red on yellow</option>
                <option value="black-grey">Black and grey</option>
              </select>
            </label>
            {#if dev.handle === "lever"}
              <label class="row" title="From its shaft to its end, mm">Length (mm)
                <input type="number" min="1" step="5" value={dev.leverLength ?? ""} placeholder="e.g. 90" onchange={(e) => save({ leverLength: Number(e.currentTarget.value) || undefined })} />
              </label>
            {/if}
          {/if}
          {#if dev.kind === "selector" || (dev.kind === "isolator" && !noShaft(dev))}
            <!-- Its positions' angles (v0.9 E26), as a clock face: a selector's left to right, a handle's 0 and I; each in
                 7.5° steps from straight up. Unset, the defaults. -->
            {@const n = dev.kind === "isolator" ? 2 : (dev.positions ?? 2)}
            {@const defaults = dev.kind === "isolator" ? usualHandleAngles(dev) : (SELECTOR_ANGLES[n] ?? SELECTOR_ANGLES[2]!)}
            {@const cur = dev.angles?.length === n ? dev.angles : defaults}
            {@const names = dev.kind === "isolator" ? ["0", "I"] : Array.from({ length: n }, (_, i) => `Position ${i + 1}`)}
            <div class="angles" title={dev.handle === "lever" ? "Where its marks are round its plate, degrees from straight up, in 7.5° steps. The lever points away from each: down when it's off, with 0 at the top" : "Where each position points, degrees from straight up, in 7.5° steps: its drawing on the door, its plate's words and Simulate's follow"}>
              <span class="capname">{dev.kind === "isolator" ? "Handle's positions" : "Positions' angles"}</span>
              {#each names as nm, i (i)}
                <label class="row">{nm}
                  <select value={String(cur[i])} onchange={(e) => { const next = [...cur]; next[i] = Number(e.currentTarget.value); save({ angles: next.every((a, k) => a === defaults[k]) ? undefined : next }); }}>
                    {#each Array.from({ length: 360 / ANGLE_STEP + 1 }, (_, k) => -180 + k * ANGLE_STEP) as a (a)}<option value={String(a)}>{a > 0 ? "+" : ""}{a}°, {clockText(a)}</option>{/each}
                  </select>
                </label>
              {/each}
              {#if dev.angles}<button class="link" onclick={() => save({ angles: undefined })}>Back to the usual</button>{/if}
            </div>
          {/if}
          {#if dev.kind === "pushbutton"}
            <!-- A lamp in it (v0.9 E156): its voltage and its draw are under Electrical, as a lamp's are. -->
            <label class="row check" title="It has a lamp in it, with terminals of its own (X1, X2): in Draft, a Lamp on the rung that lights it, its Lit push button this one. One part, with one tag">
              <input type="checkbox" checked={dev.illuminated === true} onchange={(e) => save({ illuminated: e.currentTarget.checked || undefined })} /> Illuminated
            </label>
            {#if dev.illuminated}
              <label class="row" title="Its lamp's colour, and its head's, shown on the door as PB over its code. Empty, its lamp's own, as drawn">Colour
                <select value={dev.colour ?? ""} onchange={(e) => save({ colour: e.currentTarget.value || undefined })}>
                  <option value="">Its lamp's own</option>
                  {#each LAMP_COLOURS as c (c.code)}<option value={c.code}>{c.name[0]!.toUpperCase() + c.name.slice(1)}</option>{/each}
                </select>
              </label>
            {:else}
            <!-- A push button's colour (v0.8 E141): shown on the door layout as PB over its code; not on the schematic. -->
            <label class="row" title="Its colour, shown on the door layout as PB over its code. The schematic doesn't show it">Colour
              <select value={dev.colour ?? "Bk"} onchange={(e) => save({ colour: e.currentTarget.value })}>
                {#each BUTTON_COLOURS as c (c.code)}<option value={c.code}>{c.label}</option>{/each}
              </select>
            </label>
            {/if}
          {/if}
          {#if dev.kind === "earthBar" || !dev.kind}
            <!-- An earth bar's thread (v0.8 E291); its ways are under Electrical. Taken onto the bar by hand. -->
            <label class="row" title="Its thread: the bar on the layout is greyed at this, and Check says where it's otherwise (Take the device's). Empty, the layout's stands">Thread
              <select value={dev.thread ?? ""} onchange={(e) => save({ thread: e.currentTarget.value || undefined })}>
                <option value="">–</option>
                {#each EARTH_BAR_THREADS as t (t)}<option value={t}>{t}</option>{/each}
              </select>
            </label>
          {/if}
        </section>
      {/if}
      {#if says.comms}
        <!-- What it can do on a network (v0.7 E22): Check reads it for the networks on its ports. -->
        {@const c = dev.comms ?? {}}
        {@const setComms = (patch: Partial<DeviceComms>) => save({ comms: { ...c, ...patch } })}
        {@const listOf = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean)}
        <section>
          <h4>Network</h4>
          <label class="row" title="The protocols its Ethernet port speaks, one or more, comma between: Check warns of a LAN on it with another">Ethernet speaks <input value={(c.ethernet ?? []).join(", ")} placeholder="e.g. BACnet/IP, Modbus TCP" onchange={(e) => setComms({ ethernet: listOf(e.currentTarget.value) })} /></label>
          <label class="row" title="The protocols its RS-485 port speaks: Check warns of a bus on it with another">RS-485 speaks <input value={(c.serial ?? []).join(", ")} placeholder="e.g. BACnet MS/TP, Modbus RTU" onchange={(e) => setComms({ serial: listOf(e.currentTarget.value) })} /></label>
          <label class="row" title="The most devices a bus port takes: Check warns of a bus with more">Bus port takes <span class="wh"><input class="short" type="number" min="0" step="1" value={c.busMax ?? ""} placeholder="–" onchange={(e) => setComms({ busMax: Math.floor(num(e.currentTarget.value) || 0) || undefined })} /></span></label>
          <label class="row">BACnet profile <input value={c.bacnetProfile ?? ""} placeholder="e.g. B-BC" onchange={(e) => setComms({ bacnetProfile: e.currentTarget.value })} /></label>
          <label class="tick"><input type="checkbox" checked={c.bbmd === true} onchange={(e) => setComms({ bbmd: e.currentTarget.checked })} /> Can be a BBMD</label>
          <label class="tick"><input type="checkbox" checked={c.router === true} onchange={(e) => setComms({ router: e.currentTarget.checked })} /> Can route between networks</label>
        </section>
      {/if}
      {#if dev.kind === "module" || dev.module}
        <!-- A controller module's outputs (v0.8 E338, E339): held here, they govern every module that's this device (R46). -->
        <section>
          <h4>Outputs <span class="hint">set here, every module that's this device takes them; empty, each module's own stand</span></h4>
          <label class="row" title="A changeover relay (IN, NO, NC), a relay with NO only, a transistor (DC only), a triac (24 V AC) or a solid-state relay">Digital outputs
            <select value={dev.doType ?? ""} onchange={(e) => save({ doType: (e.currentTarget.value || undefined) as OutputType | undefined })}>
              <option value="">Not said</option>
              {#each OUTPUT_TYPES as t (t.value)}<option value={t.value}>{t.label}</option>{/each}
            </select>
          </label>
          <label class="row" title="The most each digital output can switch">Max current <span class="wh"><input class="short" type="number" min="0" step="any" value={dev.doMaxA ?? ""} placeholder="–" onchange={(e) => save({ doMaxA: num(e.currentTarget.value) || undefined })} /> A a channel</span></label>
          <label class="row" title="The most its power output (a 24 V out for field devices) can give">24 V out <span class="wh"><input class="short" type="number" min="0" step="any" value={dev.outMaxA ?? ""} placeholder="–" onchange={(e) => save({ outMaxA: num(e.currentTarget.value) || undefined })} /> A at most</span></label>
        </section>
        <!-- Its digital inputs (v0.9 E61): what it takes, which varies by maker; set here, every module that's this device takes them. -->
        <section>
          <h4>Inputs <span class="hint">set here, every module that's this device takes them; empty, each module's own stand</span></h4>
          <DigitalInputs
            wets={dev.diWets}
            reads={dev.diReads ?? []}
            onwets={(v) => save({ diWets: v ?? undefined })}
            onreads={(v) => save({ diReads: v.length ? v : undefined })}
          />
        </section>
        <!-- Its commons (v0.9 E330, R46): linked inside or each its own; set here, every module that's this device takes it. -->
        <section>
          <h4>Commons <span class="hint">set here, every module that's this device takes it; not said, each module's own stands</span></h4>
          <label class="row" title="Its shared returns (C, RET, 0 V): joined inside the module, as most datasheets have them, or each a terminal of its own">Its commons
            <select value={dev.commons ?? ""} onchange={(e) => save({ commons: (e.currentTarget.value || undefined) as "linked" | "each" | undefined })}>
              <option value="">Not said</option>
              <option value="linked">Linked inside</option>
              <option value="each">Each its own</option>
            </select>
          </label>
        </section>
      {/if}
      {#if uniNames.length || dev.channelCaps}
        <!-- What its universal channels can be (v0.8 E340), and what an analogue input does with a sensor (E341). -->
        <section class="caps">
          <h4>Universal channels <span class="hint">{dev.channelCaps ? "as ticked: a point they don't take isn't offered them" : "nothing set: they take everything"}</span></h4>
          {#if uniNames.length}
            <label class="row">Set for
              <select value={capsFor} onchange={(e) => (capsFor = e.currentTarget.value)}>
                <option value="">All its universal channels</option>
                {#each uniNames as c (c)}<option value={c}>{c}{dev.channelCaps?.by?.[c] ? " (its own)" : ""}</option>{/each}
              </select>
            </label>
          {/if}
          <label class="tick"><input type="checkbox" checked={capsShown.di} onchange={(e) => setCap({ di: e.currentTarget.checked })} /> Digital input</label>
          <label class="tick"><input type="checkbox" checked={capsShown.do} onchange={(e) => setCap({ do: e.currentTarget.checked })} /> Digital output</label>
          <div class="capgroup">
            <span class="capname">Analogue input</span>
            <span class="ticks">{#each READ_NAMED as s (s)}<label><input type="checkbox" checked={capsShown.ai.includes(s)} onchange={(e) => tickSignal("ai", s, e.currentTarget.checked)} /> {s}</label>{/each}</span>
            <label class="tick" title="It puts out 24 V to power a 2-wire 4–20 mA transmitter on its loop"><input type="checkbox" checked={capsShown.loop} disabled={!capsShown.ai.includes("4–20 mA")} onchange={(e) => setCap({ loop: e.currentTarget.checked })} /> Powers a 4–20 mA loop</label>
          </div>
          <div class="capgroup">
            <span class="capname">Analogue output</span>
            <span class="ticks">{#each DRIVEN_NAMED as s (s)}<label><input type="checkbox" checked={capsShown.ao.includes(s)} onchange={(e) => tickSignal("ao", s, e.currentTarget.checked)} /> {s}</label>{/each}</span>
          </div>
          <div class="capacts">
            {#if capsFor && dev.channelCaps?.by?.[capsFor]}<button class="link" onclick={sameAsAll}>Same as all</button>{/if}
            {#if dev.channelCaps}<button class="link" onclick={() => { capsFor = ""; save({ channelCaps: undefined }); }}>Clear: take everything</button>{/if}
          </div>
        </section>
      {/if}
      {#if dev.kind === "plant"}
        <!-- A plant device's terminals (v0.8 E267): a row each; a plant given it takes them in order. -->
        <section class="wide">
          <h4>Terminals <span class="hint">{terms.length ? `${terms.length}, in order: a plant given this device takes them` : "none yet"}</span></h4>
          {#if terms.length}
            <table>
              <thead><tr><th title="A whole number, the maker's reference">Number</th><th title="What's read at the terminal: L, N, COM, Y1">Id</th><th>Group</th><th title="A terminal, or a port drawn as its symbol">Shown as</th><th></th></tr></thead>
              <tbody>
                {#each terms as t, i (i)}
                  <tr>
                    <td><input value={t.n} disabled={!!t.shownAs} placeholder="–" onchange={(e) => setTerm(i, { n: /^\d+$/.test(e.currentTarget.value.trim()) ? e.currentTarget.value : t.n })} /></td>
                    <td><input value={t.id ?? ""} onchange={(e) => setTerm(i, { id: e.currentTarget.value })} /></td>
                    <td><input value={t.group ?? ""} onchange={(e) => setTerm(i, { group: e.currentTarget.value })} /></td>
                    <td>
                      <select value={t.shownAs ?? ""} onchange={(e) => setTerm(i, { shownAs: (e.currentTarget.value || undefined) as PortKind | undefined })}>
                        <option value="">Terminal</option>
                        {#each PORT_KINDS as k (k.value)}<option value={k.value}>{k.label}</option>{/each}
                      </select>
                    </td>
                    <td><button class="x" title="Delete this terminal" onclick={() => setTerms(terms.filter((_, j) => j !== i))}>✕</button></td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
          <button onclick={newTerm}>New terminal</button>
        </section>
      {/if}
      {#if lib}
        <section class="wide">
          <h4>Notes and pictures</h4>
          <label class="row">Notes <input value={lib.notes} placeholder="e.g. coil 24 V DC, 4 changeover" onchange={(e) => save({ notes: e.currentTarget.value })} /></label>
          <div class="files">
            {#each lib.files as f (f.name)}
              <span class="file">
                <a href={api.devices.fileUrl(lib.id, f.name)} target="_blank" rel="noreferrer">🖼 {f.name}</a>
                <button class="x" title="Remove this picture" onclick={() => run("rmf", async () => deviceLibrary.put(await api.devices.removeFile(lib.id, f.name)))}>×</button>
              </span>
            {/each}
            <label class="button" title="Add pictures of the device: each is made small (1024 px at most) as it's added">
              {busy === "files" ? "Adding…" : "Add pictures…"}
              <input
                type="file"
                multiple
                accept="image/*"
                hidden
                onchange={(e) => {
                  const files = [...(e.currentTarget.files ?? [])];
                  e.currentTarget.value = "";
                  if (files.length) void addFiles(lib, files);
                }}
              />
            </label>
          </div>
        </section>
      {/if}
    </div>
    {#if !lib && editor.project.useDeviceLibrary !== false}
      <p class="hint foot">Notes and pictures are kept with its library device: the Library tab.</p>
    {/if}
  {/key}
{/if}

<!-- One setting a device gives its part (v0.8 E291): empty (–), what Draft sets stands. -->
{#snippet drive(d: Drive)}
  {@const v = dev ? (dev as unknown as Record<string, unknown>)[d.field] : undefined}
  {@const tip = d.terminals ? "Set on the part it's given: greyed there at this, and Check says where it's drawn otherwise (Take the device's). Empty, what Draft sets stands" : "Drawn on the part it's given, and simulated: greyed there at this. Empty, what Draft sets stands"}
  {#if d.type === "bool"}
    <label class="row" title={tip}>{d.label}
      <select value={v === true ? "yes" : v === false ? "no" : ""} onchange={(e) => save({ [d.field]: e.currentTarget.value === "" ? undefined : e.currentTarget.value === "yes" })}>
        <option value="">–</option><option value="yes">Yes</option><option value="no">No</option>
      </select>
    </label>
  {:else if d.type === "select"}
    <label class="row" title={tip}>{d.label}
      <select value={v === undefined ? "" : String(v)} onchange={(e) => { const x = e.currentTarget.value; save({ [d.field]: x === "" ? undefined : d.field === "positions" ? Number(x) : x }); }}>
        <!-- A timer's empty choice by name (v0.8 E319): a multifunction timer is set in the field, on the drawing. -->
        <option value="">{d.field === "timing" ? "Set in the field (multifunction)" : "–"}</option>
        {#each d.options ?? [] as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
      </select>
    </label>
  {:else if d.type === "number"}
    <label class="row" title={tip}>{d.label}
      <span class="wh">
        <select class="short" value={v === undefined ? "" : String(v)} onchange={(e) => { const x = e.currentTarget.value; save({ [d.field]: x === "" ? undefined : Number(x) }); }}>
          <option value="">–</option>
          {#each Array.from({ length: (d.max ?? 0) - (d.min ?? 0) + 1 }, (_, i) => (d.min ?? 0) + i) as n (n)}<option value={String(n)}>{n}</option>{/each}
        </select>
      </span>
    </label>
  {:else if d.field === "made"}
    <!-- A selector's positions table on its device (v0.8 E363): a row a pole on it, a click makes or breaks it; the
         empty row below adds a pole. Empty, what Draft sets stands. -->
    {@const pos = (dev?.positions === 3 ? "3" : dev?.positions === 4 ? "4" : "2") as "2" | "3" | "4"}
    {@const order = pos === "3" ? [1, 0, 2] : pos === "4" ? [0, 1, 2, 3] : [0, 1]}
    {@const table = typeof v === "string" && v ? v.split(";").map((x) => x.split(",").filter(Boolean).map(Number)) : []}
    {@const put = (rows: number[][]) => save({ made: rows.filter((r) => r.length).map((r) => [...r].sort((x, y) => x - y).join(",")).join(";") || undefined })}
    <div class="row" title={tip}>{d.label}
      {#if table.length}<button class="link" onclick={() => save({ made: undefined })}>Clear</button>{/if}
    </div>
    <PositionsGrid
      heads={order.map((i) => ({ pos: i, code: positionCode(pos, i), name: "" }))}
      rows={[...table, []].map((made, k) => ({ label: k < table.length ? `/${k + 1}` : "+", made, toggle: (i: number) => { const next = table.map((r) => [...r]); if (k >= next.length) next.push([]); next[k] = made.includes(i) ? made.filter((x) => x !== i) : [...made, i]; put(next); } }))}
    />
  {:else}
    <label class="row" title={tip}>{d.label} <input value={String(v ?? "")} placeholder="–" onchange={(e) => save({ [d.field]: e.currentTarget.value.trim() || undefined })} /></label>
  {/if}
{/snippet}

<style>
  /* Its page (v0.8 E290): a heading, then headed blocks, two across where there's room. */
  .dhead {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: flex-start;
    margin-bottom: 10px;
  }
  .dtitle {
    flex: 1 1 240px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .dkind {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--accent);
  }
  .dname {
    font-size: 18px;
    font-weight: 600;
    color: var(--text);
    overflow-wrap: anywhere;
  }
  .quiet {
    font-size: 12px;
    color: var(--text-3);
  }
  .acts {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 3px;
  }
  .chip {
    font-size: 11px;
    color: var(--text-3);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 0 7px;
    line-height: 18px;
    white-space: nowrap;
  }
  .chip b {
    font-weight: 500;
    color: var(--text);
  }
  .chip.unset {
    border-color: var(--warn);
  }
  .chip.unset b {
    color: var(--warn);
  }
  .blocks {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 12px 22px;
  }
  section {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }
  section.wide {
    grid-column: 1 / -1;
  }
  h4 {
    margin: 0 0 2px;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--line);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-2);
  }
  h4 .hint {
    text-transform: none;
    letter-spacing: 0;
    font-weight: normal;
  }
  /* A label to the left of its box (v0.8 E290); number boxes short, the unit beside. */
  .row {
    display: grid;
    grid-template-columns: 96px minmax(0, 1fr);
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--text-2);
  }
  .wh {
    flex-wrap: wrap;
  }
  .row > input,
  .row > select {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  input.short,
  select.short {
    width: 4.6em;
  }
  label.tick {
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }
  .foot {
    margin-top: 12px;
  }
  .wh input.mm {
    width: 3.9em;
  }
  section.wide table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    margin-bottom: 6px;
  }
  section.wide th:nth-child(1) {
    width: 17%;
  }
  section.wide th:nth-child(4) {
    width: 36%;
  }
  section.wide th:nth-child(5) {
    width: 26px;
  }
  section.wide th {
    text-align: left;
    font-weight: 500;
    font-size: 12px;
    color: var(--text-3);
  }
  section.wide td input,
  section.wide td select {
    width: 100%;
  }
  section.wide .x {
    padding: 2px 6px;
  }
  /* A voltage with AC or DC still to pick (v0.6 E30): a notice on the form, not a finding. */
  select.amber {
    border-color: var(--warn);
    background: var(--warn-bg);
  }
  /* Universal channels (v0.8 E340): each kind on its line, its signals small after it. */
  .capgroup {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 4px 0;
  }
  .capname {
    font-size: 12px;
  }
  .capgroup .ticks {
    display: flex;
    flex-wrap: wrap;
  }
  .capacts {
    display: flex;
    gap: 12px;
  }
  /* *Range* and *Separate AC and DC* (v0.8 E370): small, under Takes, quiet until wanted. */
  .ticks label {
    flex-direction: row;
    font-size: 11px;
    color: var(--text-3);
    display: inline-flex;
    align-items: center;
    gap: 3px;
    margin-right: 10px;
  }
  .ticks .wh input {
    width: auto;
    margin: 0;
  }
  .wh .sub {
    font-size: 11px;
    color: var(--text-3);
  }
  .amber-note {
    margin: -2px 0 0;
    font-size: 12px;
    color: var(--warn);
  }
  .who {
    display: flex;
    flex-direction: column;
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 0;
  }
  .none {
    margin: 0;
    color: var(--error);
  }
  .error {
    color: var(--error);
    font-size: 12px;
    margin: 0;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--text-2);
  }
  .wh {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .wh input {
    width: 4.6em;
  }
  .files {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    font-size: 12px;
  }
  .file {
    display: inline-flex;
    gap: 2px;
    align-items: center;
  }
  .x {
    border: none;
    background: none;
    color: var(--error);
    cursor: pointer;
    padding: 0 2px;
  }
  label.button {
    display: inline-block;
    border: 1px solid var(--line);
    border-radius: 4px;
    padding: 2px 8px;
    cursor: pointer;
    color: inherit;
  }
  .ticks {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
  }
</style>
