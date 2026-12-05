<script lang="ts">
  import type { DeviceComms } from "../../core/addresses";
  /**
   * A device's Properties in Design's Devices view (v0.5 A70): the device the
   * picked row has, or a device picked by itself. This is where a device is
   * edited. A device from the shared library is edited there, and this
   * project's copy follows; one made in this project is edited here.
   */
  import { SUITS } from "../../core/ga";
  import { rowsUsing, type DeviceRow } from "../../core/devicerows";
  import { deviceSays, type DeviceEntry, type ProjectDevice, type Takes } from "../../core/devices";
  import { removeProjectDevice, renameDevice, updateProjectDevice, useLibraryDevice } from "../../core/ops";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import { smallPicture } from "../pictures";

  let { editor, rows }: { editor: Editor; rows: DeviceRow[] } = $props();

  const useLib = $derived(editor.project.useDeviceLibrary !== false);
  $effect(() => {
    if (useLib) void deviceLibrary.load();
  });
  const row = $derived(editor.designPick.row ? rows.find((r) => r.key === editor.designPick.row) : undefined);
  const dev = $derived(row ? row.device : editor.designPick.device ? editor.project.devices?.find((d) => d.id === editor.designPick.device) : undefined);
  const lib = $derived(dev?.library ? deviceLibrary.get(dev.id) : undefined);
  const users = $derived(dev ? rowsUsing(rows, dev.id) : []);
  /** The library's entry when it says something the project's copy doesn't. */
  const newer = $derived(dev && lib && (lib.w !== dev.w || lib.h !== dev.h || lib.d !== dev.d || lib.name !== dev.name || lib.maker !== dev.maker || lib.part !== dev.part || lib.kind !== dev.kind) ? lib : undefined);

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

  type Patch = Partial<Pick<DeviceEntry, "name" | "maker" | "part" | "kind" | "w" | "h" | "d" | "va" | "ways" | "takes" | "gives" | "ratingVa" | "efficiency" | "poles" | "ratedA" | "prints" | "notes" | "comms">>;
  /** One change: to the library entry (the copy follows), or to this project's own device. */
  function save(patch: Patch) {
    const d = dev;
    if (!d) return;
    if (d.library && lib) {
      void run("save", async () => {
        // null clears a value in the library (undefined wouldn't be sent).
        const sent = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === undefined || v === 0 ? null : v]));
        const e = await api.devices.update(d.id, sent as never);
        deviceLibrary.put(e);
        editor.apply((p) => void useLibraryDevice(p, e));
      });
      return;
    }
    const { notes: _notes, ...rest } = patch;
    editor.apply((p) => updateProjectDevice(p, d.id, rest as Partial<ProjectDevice>));
  }
  const num = (v: string) => Number(v);
  const says = $derived(deviceSays(dev?.kind ?? ""));
  /** What it takes: a value, with AC, DC or Either beside it, nothing picked to start with (v0.6 E30). */
  function setTakes(v: number, kind: Takes["kind"]) {
    save({ takes: v > 0 ? { v, ...(kind ? { kind } : {}) } : undefined });
  }
  function setGives(v: number, ac: boolean | undefined) {
    save({ gives: v > 0 ? { v, ...(ac === undefined ? {} : { ac }) } : undefined });
  }

  async function toLibrary(d: ProjectDevice) {
    await run("up", async () => {
      const e = await api.devices.add({ name: d.name, maker: d.maker, part: d.part, kind: d.kind, w: d.w, h: d.h, d: d.d, ...(d.module ? { module: d.module } : {}), ...(d.va ? { va: d.va } : {}), ...(d.takes ? { takes: d.takes } : {}), ...(d.gives ? { gives: d.gives } : {}), ...(d.ratingVa ? { ratingVa: d.ratingVa } : {}), ...(d.efficiency ? { efficiency: d.efficiency } : {}), ...(d.poles ? { poles: d.poles } : {}), ...(d.ratedA ? { ratedA: d.ratedA } : {}), ...(d.prints ? { prints: d.prints } : {}), ...(d.ways ? { ways: d.ways } : {}), ...(d.comms ? { comms: d.comms } : {}) });
      deviceLibrary.put(e);
      // The project now has the library's entry in place of its own.
      editor.apply((p) => {
        useLibraryDevice(p, e);
        renameDevice(p, d.id, e.id);
        removeProjectDevice(p, d.id);
      });
      if (editor.designPick.device === d.id) editor.designPick = { plant: [], device: e.id };
    });
  }
  async function addFiles(e: DeviceEntry, files: File[]) {
    await run("files", async () => {
      let x = e;
      // Made small first (v0.8 E14); a file that isn't a picture is refused with the reason.
      for (const f of files) x = await api.devices.addFile(e.id, await smallPicture(f));
      deviceLibrary.put(x);
    });
  }
  function remove(d: ProjectDevice) {
    const n = users.length;
    if (n && !confirm(`Take ${d.name} out of this project? ${n === 1 ? "One thing has" : `${n} things have`} it, and will have no device.`)) return;
    editor.apply((p) => removeProjectDevice(p, d.id));
    if (editor.designPick.device === d.id) editor.designPick = { plant: [] };
  }
  const usedBy = (list: DeviceRow[]) => {
    const tags = list.map((r) => r.tag);
    if (!tags.length) return "not used yet";
    if (tags.length <= 3) return `used by ${tags.slice(0, -1).join(", ")}${tags.length > 1 ? " and " : ""}${tags[tags.length - 1]}`;
    return `used by ${tags.slice(0, 2).join(", ")} and ${tags.length - 2} more`;
  };
</script>

{#if !row && !dev}
  <p class="hint">Pick a row to see its device here. Tick rows, or a whole group, to give them one with <strong>Set picked to…</strong>.</p>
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
    <span class="hint">Device{dev.library ? " from the shared library" : ""} · {usedBy(users)}</span>
  </div>
  {#if error}<p class="error">{error}</p>{/if}
  {#if dev.library && !lib && useLib && deviceLibrary.loaded}
    <p class="hint">It's no longer in the shared library: this project keeps its copy as it was.</p>
  {/if}
  {#if newer}
    <p class="hint">The library says something else now ({newer.w} × {newer.h}). <button class="link-btn" onclick={() => editor.apply((p) => void useLibraryDevice(p, newer))}>Take the library's</button></p>
  {/if}
  {#key dev.id}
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
    {#if says.poles}
      <label title="How many poles (changeover contacts) it has. Draft numbers a relay's terminals; only Check reads this, warning when its contacts use more">Poles <input type="number" min="0" step="1" value={dev.poles ?? ""} placeholder="–" onchange={(e) => save({ poles: Math.floor(num(e.currentTarget.value) || 0) })} /></label>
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
      <label title="How many wires it takes. Each wire drawn onto a distribution block needs a way, and Check warns when the block's device has fewer">Ways <input type="number" min="0" step="1" value={dev.ways ?? ""} placeholder="–" onchange={(e) => save({ ways: Math.floor(num(e.currentTarget.value) || 0) })} /></label>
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
    {:else if !dev.library}
      <p class="hint">Pictures are kept in the shared library: {useLib ? "put it there with To library to add them." : "this project doesn't use it (Project settings)."}</p>
    {/if}
    <div class="buttons">
      {#if !dev.library && useLib}<button disabled={!!busy} onclick={() => void toLibrary(dev)} title="Put it in the shared library, for other projects and for its pictures">To library</button>{/if}
      <button class="danger" onclick={() => remove(dev)} title="Take it out of this project: what has it has no device (the shared library keeps its entry)">Delete device</button>
    </div>
  {/key}
{/if}

<style>
  /* A voltage with AC or DC still to pick (v0.6 E30): a notice on the form, not a finding. */
  select.amber {
    border-color: #d08a00;
    background: #fff7e6;
  }
  .amber-note {
    margin: -2px 0 0;
    font-size: 12px;
    color: #b36b00;
  }
  .who {
    display: flex;
    flex-direction: column;
  }
  .hint {
    font-size: 12px;
    color: #778;
    margin: 0;
  }
  .none {
    margin: 0;
    color: #b33;
  }
  .error {
    color: #b33;
    font-size: 12px;
    margin: 0;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: #556;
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
    color: #556;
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
    color: #778;
    border-top: 1px solid #eef0f2;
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
    color: #b33;
    cursor: pointer;
    padding: 0 2px;
  }
  label.button {
    display: inline-block;
    border: 1px solid #ccd2d8;
    border-radius: 4px;
    padding: 2px 8px;
    cursor: pointer;
    color: inherit;
  }
  .buttons {
    display: flex;
    gap: 6px;
    border-top: 1px solid #eef0f2;
    padding-top: 8px;
  }
  .danger {
    color: #b33;
  }
  .link-btn {
    border: none;
    background: none;
    color: #1e6ee6;
    padding: 0;
    cursor: pointer;
    font: inherit;
  }
</style>
