<script lang="ts">
  import { kindDrives } from "../../core/drives";
  import type { DrivenField } from "../../core/devices";
  import { EARTH_BAR_THREADS } from "../../core/model";
  import type { DeviceComms } from "../../core/addresses";
  /**
   * A device's Properties in Design's Devices view (v0.5 A70): the device the picked row has, a device picked
   * in the Devices window's Project tab, or one picked in its Library tab. This is where a device is edited,
   * in the place it lives (v0.8 E114): a project's device in the project, a library device in the library.
   * Editing one never changes the other; they're brought together only by a sync, from the Devices window.
   */
  import { SUITS } from "../../core/ga";
  import { rowsUsing, type DeviceRow } from "../../core/devicerows";
  import { BUTTON_COLOURS, deviceSays, type DeviceEntry, type DeviceTerminal, type ProjectDevice, type Takes } from "../../core/devices";
  import { LAMP_COLOURS } from "../../core/symbols";
  import { PORT_KINDS, type PortKind } from "../../core/model";
  import { updateProjectDevice } from "../../core/ops";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import { smallPicture } from "../pictures";

  /** `pick`: the Devices window's own pick (v0.8 E246: it never moves Design's); else Design's picked row or device. */
  let { editor, rows, pick }: { editor: Editor; rows: DeviceRow[]; pick?: { device?: string; libDevice?: string } } = $props();
  const at = $derived(pick ?? editor.designPick);

  const row = $derived(!pick && editor.designPick.row ? rows.find((r) => r.key === editor.designPick.row) : undefined);
  /** A library device picked in the Devices window: edited in the library. */
  const lib = $derived(at.libDevice ? deviceLibrary.get(at.libDevice) : undefined);
  const own = $derived(row ? row.device : at.device ? editor.project.devices?.find((d) => d.id === at.device) : undefined);
  const dev: ProjectDevice | DeviceEntry | undefined = $derived(lib ?? own);
  const users = $derived(own ? rowsUsing(rows, own.id) : []);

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

  type Patch = Partial<Pick<DeviceEntry, "name" | "maker" | "part" | "kind" | "w" | "h" | "d" | "va" | "ways" | "takes" | "gives" | "ratingVa" | "efficiency" | "poles" | "ratedA" | "prints" | "notes" | "comms" | "colour" | "terminals" | DrivenField>>;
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
  const says = $derived(deviceSays(dev?.kind ?? ""));
  /** What it takes: a value, with AC, DC or Either beside it, nothing picked to start with (v0.6 E30). */
  function setTakes(v: number, kind: Takes["kind"]) {
    save({ takes: v > 0 ? { v, ...(kind ? { kind } : {}) } : undefined });
  }
  function setGives(v: number, ac: boolean | undefined) {
    save({ gives: v > 0 ? { v, ...(ac === undefined ? {} : { ac }) } : undefined });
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
  <div class="who">
    <strong>{dev.name}</strong>
    <span class="hint">{lib ? "In the library: editing it changes the library alone" : `Device in this project · ${usedBy(users)}`}</span>
    <span class="serial" title="Its serial: how this device and its twin in the library (or in a project) are matched, never by name">Serial {dev.serial}</span>
  </div>
  {#if error}<p class="error">{error}</p>{/if}
  {#key (lib ? "lib:" : "") + dev.id}
    <label>Name <input value={dev.name} onchange={(e) => save({ name: e.currentTarget.value })} /></label>
    <div class="two">
      <label>Maker <input value={dev.maker} placeholder="Maker" onchange={(e) => save({ maker: e.currentTarget.value })} /></label>
      <label>Part number <input value={dev.part} placeholder="Part number" onchange={(e) => save({ part: e.currentTarget.value })} /></label>
    </div>
    <label>
      Suits
      <select value={dev.kind} onchange={(e) => save({ kind: e.currentTarget.value })}>
        <option value="">Anything</option>
        {#each SUITS as k (k.key)}<option value={k.key}>{k.label}</option>{/each}
      </select>
    </label>
    <div class="size" title="Width × height as seen on the backplate (along the rail × up the panel), and depth, from the datasheet's dimensions">
      <span class="lbl">Size, W × H × D mm</span>
      <span class="wh">
        <input type="number" min="1" step="0.1" value={dev.w} onchange={(e) => num(e.currentTarget.value) > 0 && save({ w: num(e.currentTarget.value) })} /> ×
        <input type="number" min="1" step="0.1" value={dev.h} onchange={(e) => num(e.currentTarget.value) > 0 && save({ h: num(e.currentTarget.value) })} /> ×
        <input type="number" min="0" step="0.1" value={dev.d} onchange={(e) => save({ d: num(e.currentTarget.value) || 0 })} />
      </span>
    </div>
    {#if says.takes}
      <div class="size" title="What supply it takes. Check warns when it's fed from a supply that gives something else">
        <span class="lbl">Takes</span>
        <span class="wh">
          <input type="number" min="0" step="any" value={dev.takes?.v ?? ""} placeholder="–" onchange={(e) => setTakes(num(e.currentTarget.value), dev.takes?.kind)} />
          <select value={dev.takes?.kind ?? ""} class:amber={!!dev.takes && !dev.takes.kind} aria-label="AC, DC or Either" onchange={(e) => dev.takes && setTakes(dev.takes.v, (e.currentTarget.value || undefined) as Takes["kind"])}>
            <option value="">V –</option>
            <option value="ac">V AC</option>
            <option value="dc">V DC</option>
            <option value="both">V Either</option>
          </select>
        </span>
      </div>
      {#if dev.takes && !dev.takes.kind}<p class="amber-note">Pick AC, DC or Either: until then it isn't checked.</p>{/if}
      <label title="Its expected draw from its data sheet, which Simulate adds up on the supply that feeds it">Draw (VA) <input type="number" min="0" step="0.1" value={dev.va ?? ""} placeholder="–" onchange={(e) => save({ va: num(e.currentTarget.value) || 0 })} /></label>
    {/if}
    {#if says.gives}
      <div class="size" title="What it supplies, for a transformer or a power supply: Check compares it with what its loads take">
        <span class="lbl">Gives (a supply)</span>
        <span class="wh">
          <input type="number" min="0" step="any" value={dev.gives?.v ?? ""} placeholder="–" onchange={(e) => setGives(num(e.currentTarget.value), dev.gives?.ac)} />
          <select value={dev.gives?.ac === undefined ? "" : dev.gives.ac ? "ac" : "dc"} class:amber={!!dev.gives && dev.gives.ac === undefined} aria-label="AC or DC" onchange={(e) => dev.gives && setGives(dev.gives.v, e.currentTarget.value ? e.currentTarget.value === "ac" : undefined)}>
            <option value="">V –</option>
            <option value="ac">V AC</option>
            <option value="dc">V DC</option>
          </select>
        </span>
      </div>
      {#if dev.gives && dev.gives.ac === undefined}<p class="amber-note">Pick AC or DC: until then it isn't checked.</p>{/if}
      {#if dev.gives}
        <div class="two">
          <label title="What it can supply; its load in Simulate turns red over this">Rating (VA) <input type="number" min="0" step="any" value={dev.ratingVa ?? ""} placeholder="–" onchange={(e) => save({ ratingVa: num(e.currentTarget.value) || 0 })} /></label>
          <label title="What it gives out of what it takes in: its load passes up to what feeds it divided by this">Efficiency % <input type="number" min="1" max="100" value={dev.efficiency ? Math.round(dev.efficiency * 100) : ""} placeholder="85" onchange={(e) => save({ efficiency: num(e.currentTarget.value) / 100 || 0 })} /></label>
        </div>
      {/if}
    {/if}
    {#if dev.kind === "lamp"}
      <!-- A lamp's colour (v0.8 E264, R46): set, every lamp given this device is that colour, on the schematic, the door
           and in Simulate, its own kept under it; empty, the lamp's own stands. -->
      <label title="Set, every lamp given this device is this colour, its own colour greyed in Draft and kept under it. Empty, each lamp's own stands">Colour
        <select value={dev.colour ?? ""} onchange={(e) => save({ colour: e.currentTarget.value || undefined })}>
          <option value="">None: each lamp's own</option>
          {#each LAMP_COLOURS as c (c.code)}<option value={c.code}>{c.code} {c.name}</option>{/each}
        </select>
      </label>
    {/if}
    {#if dev.kind === "plant"}
      <!-- A plant device's terminals (v0.8 E267): a row each; a plant given it takes them in order. -->
      <div class="terms">
        <div class="termhead">Terminals <span class="hint">{terms.length ? `${terms.length}, in order: a plant given this device takes them` : "none yet"}</span></div>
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
      </div>
    {/if}
    {#if dev.kind === "pushbutton"}
      <!-- A push button's colour (v0.8 E141): shown on the door layout as PB over its code; not on the schematic. -->
      <label title="Its colour, shown on the door layout as PB over its code. The schematic doesn't show it">Colour
        <select value={dev.colour ?? "Bk"} onchange={(e) => save({ colour: e.currentTarget.value })}>
          {#each BUTTON_COLOURS as c (c.code)}<option value={c.code}>{c.label}</option>{/each}
        </select>
      </label>
    {/if}
    {#if says.poles}
      {@const drawn = ["mcb", "isolator", "fuse", "pushbutton", "selector"].includes(dev.kind)}
      <label title={drawn ? "How many poles it has: its part is greyed at this, and Check says where it's drawn with another (Take the device's, in its Properties)" : "How many poles (changeover contacts) it has. Draft numbers a relay's terminals; only Check reads this, warning when its contacts use more"}>Poles <input type="number" min="0" step="1" value={dev.poles ?? ""} placeholder="–" onchange={(e) => save({ poles: Math.floor(num(e.currentTarget.value) || 0) })} /></label>
    {/if}
    <!-- What else it sets on its part (v0.8 E291): empty, what Draft sets stands. Poles and ways have their own rows. -->
    {#each kindDrives(dev.kind).filter((d) => d.field !== "poles" && d.field !== "ways") as d (d.field)}
      {@const v = (dev as unknown as Record<string, unknown>)[d.field]}
      {@const tip = d.terminals ? "Set on the part it's given: greyed there at this, and Check says where it's drawn otherwise (Take the device's). Empty, what Draft sets stands" : "Drawn on the part it's given, and simulated: greyed there at this. Empty, what Draft sets stands"}
      {#if d.type === "bool"}
        <label title={tip}>{d.label}
          <select value={v === true ? "yes" : v === false ? "no" : ""} onchange={(e) => save({ [d.field]: e.currentTarget.value === "" ? undefined : e.currentTarget.value === "yes" })}>
            <option value="">–</option><option value="yes">Yes</option><option value="no">No</option>
          </select>
        </label>
      {:else if d.type === "select"}
        <label title={tip}>{d.label}
          <select value={v === undefined ? "" : String(v)} onchange={(e) => { const x = e.currentTarget.value; save({ [d.field]: x === "" ? undefined : d.field === "positions" ? Number(x) : x }); }}>
            <option value="">–</option>
            {#each d.options ?? [] as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
          </select>
        </label>
      {:else if d.type === "number"}
        <label title={tip}>{d.label}
          <select value={v === undefined ? "" : String(v)} onchange={(e) => { const x = e.currentTarget.value; save({ [d.field]: x === "" ? undefined : Number(x) }); }}>
            <option value="">–</option>
            {#each Array.from({ length: (d.max ?? 0) - (d.min ?? 0) + 1 }, (_, i) => (d.min ?? 0) + i) as n (n)}<option value={String(n)}>{n}</option>{/each}
          </select>
        </label>
      {:else}
        <label title={tip}>{d.label} <input value={String(v ?? "")} placeholder="–" onchange={(e) => save({ [d.field]: e.currentTarget.value.trim() || undefined })} /></label>
      {/if}
    {/each}
    {#if dev.kind === "earthBar" || !dev.kind}
      <!-- An earth bar's thread (v0.8 E291); its ways are Ways. Taken onto the bar by hand. -->
      <label title="Its thread: the bar on the layout is greyed at this, and Check says where it's otherwise (Take the device's). Empty, the layout's stands">Thread
        <select value={dev.thread ?? ""} onchange={(e) => save({ thread: e.currentTarget.value || undefined })}>
          <option value="">–</option>
          {#each EARTH_BAR_THREADS as t (t)}<option value={t}>{t}</option>{/each}
        </select>
      </label>
    {/if}
    {#if says.rated}
      <!-- A protective or switching device's rated current, and what prints with it on the part (v0.8 E107). -->
      <div class="two">
        <label title="Its rated current, which Simulate reads the load through it against: over it is a warning, in amber. The part prints it in place of what's typed on it">Rated current (A) <input type="number" min="0" step="any" value={dev.ratedA ?? ""} placeholder="–" onchange={(e) => save({ ratedA: num(e.currentTarget.value) || 0 })} /></label>
        <label title="What else prints with its rated current on the part: a curve, a breaking capacity">Prints <input value={dev.prints ?? ""} placeholder="e.g. type B" onchange={(e) => save({ prints: e.currentTarget.value })} /></label>
      </div>
    {/if}
    {#if says.comms}
      <!-- What it can do on a network (v0.7 E22): Check reads it for the networks on its ports. -->
      {@const c = dev.comms ?? {}}
      {@const setComms = (patch: Partial<DeviceComms>) => save({ comms: { ...c, ...patch } })}
      {@const listOf = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean)}
      <div class="section">Network</div>
      <label title="The protocols its Ethernet port speaks, one or more, comma between: Check warns of a LAN on it with another">Ethernet speaks <input value={(c.ethernet ?? []).join(", ")} placeholder="e.g. BACnet/IP, Modbus TCP" onchange={(e) => setComms({ ethernet: listOf(e.currentTarget.value) })} /></label>
      <label title="The protocols its RS-485 port speaks: Check warns of a bus on it with another">RS-485 speaks <input value={(c.serial ?? []).join(", ")} placeholder="e.g. BACnet MS/TP, Modbus RTU" onchange={(e) => setComms({ serial: listOf(e.currentTarget.value) })} /></label>
      <div class="two">
        <label title="The most devices a bus port takes: Check warns of a bus with more">Bus port takes <input type="number" min="0" step="1" value={c.busMax ?? ""} placeholder="–" onchange={(e) => setComms({ busMax: Math.floor(num(e.currentTarget.value) || 0) || undefined })} /></label>
        <label>BACnet profile <input value={c.bacnetProfile ?? ""} placeholder="e.g. B-BC" onchange={(e) => setComms({ bacnetProfile: e.currentTarget.value })} /></label>
      </div>
      <label class="tick"><input type="checkbox" checked={c.bbmd === true} onchange={(e) => setComms({ bbmd: e.currentTarget.checked })} /> Can be a BBMD</label>
      <label class="tick"><input type="checkbox" checked={c.router === true} onchange={(e) => setComms({ router: e.currentTarget.checked })} /> Can route between networks</label>
    {/if}
    {#if says.ways}
      <label title={dev.kind === "block" ? "How many wires it takes. Each wire drawn onto a distribution block needs a way, and Check warns when the block's device has fewer" : "How many ways or terminals it has: its part is greyed at this, and Check says where it's drawn with another (Take the device's)"}>{dev.kind === "connBlock" ? "Terminals" : "Ways"} <input type="number" min="0" step="1" value={dev.ways ?? ""} placeholder="–" onchange={(e) => save({ ways: Math.floor(num(e.currentTarget.value) || 0) })} /></label>
    {/if}
    {#if lib}
      <label>Notes <input value={lib.notes} placeholder="e.g. coil 24 V DC, 4 changeover" onchange={(e) => save({ notes: e.currentTarget.value })} /></label>
      <div class="section">Pictures</div>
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
    {:else if editor.project.useDeviceLibrary !== false}
      <p class="hint">Notes and pictures are kept with its library device: <strong>Devices…</strong>, Library.</p>
    {/if}
  {/key}
{/if}

<style>
  /* A plant device's terminals (v0.8 E267). */
  .terms {
    margin: 6px 0;
  }
  .termhead {
    font-weight: 600;
    margin-bottom: 4px;
  }
  .terms table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    margin-bottom: 6px;
  }
  .terms th:nth-child(1) {
    width: 17%;
  }
  .terms th:nth-child(4) {
    width: 36%;
  }
  .terms th:nth-child(5) {
    width: 26px;
  }
  .terms th {
    text-align: left;
    font-weight: 500;
    font-size: 12px;
    color: var(--text-3);
  }
  .terms td input,
  .terms td select {
    width: 100%;
  }
  .terms .x {
    padding: 2px 6px;
  }
  /* A voltage with AC or DC still to pick (v0.6 E30): a notice on the form, not a finding. */
  select.amber {
    border-color: var(--warn);
    background: var(--warn-bg);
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
  .serial {
    font-size: 10px;
    color: var(--text-3);
    letter-spacing: 0.04em;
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
  .two {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 8px;
  }
  .two input {
    width: 100%;
    box-sizing: border-box;
    min-width: 0;
  }
  .size {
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
    width: 5.5em;
  }
  .section {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-3);
    border-top: 1px solid var(--line);
    padding-top: 6px;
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
</style>
