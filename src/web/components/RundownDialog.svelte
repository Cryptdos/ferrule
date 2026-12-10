<script lang="ts" module>
  /** One device to sync (v0.8 E114): from the project into the library's twin, or the other way. */
  export interface SyncStep {
    dir: "toLibrary" | "toProject";
    /** The project's device, by id. */
    project: string;
    /** The library's device, by id. */
    lib: string;
  }
</script>

<script lang="ts">
  /**
   * A sync's rundown (v0.8 E114): every field that will change, from what to what, each ticked; untick any to
   * leave it. With several devices, one rundown a device (*Device 1 of 3*), with *Sync n changes*, *Skip this
   * one*, *Create new* (*Bring in as new* into a project) and *Cancel the rest*, and a line a device at the end
   * saying what was done. Nothing is changed before *Sync*.
   */
  import { deviceDiff, deviceFields, nextName, syncPatch } from "../../core/devices";
  import { bringInAsNew, syncFromLibrary } from "../../core/ops";
  import { api } from "../api";
  import { deviceLibrary } from "../devices.svelte";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, steps, onclose }: { editor: Editor; steps: SyncStep[]; onclose: () => void } = $props();

  let i = $state(0);
  let done: string[] = $state([]);
  let off: string[] = $state([]);
  let busy = $state(false);
  let error = $state("");

  const step = $derived(steps[i]);
  const proj = $derived(step ? editor.project.devices?.find((d) => d.id === step.project) : undefined);
  const lib = $derived(step ? deviceLibrary.get(step.lib) : undefined);
  /** What changes: the side being changed as it is now, against what it takes. */
  const changes = $derived(step && proj && lib ? (step.dir === "toLibrary" ? deviceDiff(lib, proj) : deviceDiff(proj, lib)) : []);
  const ticked = $derived(changes.filter((c) => !off.includes(c.field)));
  const name = $derived(step?.dir === "toLibrary" ? proj?.name : lib?.name);
  const toWhere = $derived(step?.dir === "toLibrary" ? "the library" : "this project");
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  function next(line: string) {
    done = [...done, line];
    off = [];
    error = "";
    i += 1;
  }
  async function act(fn: () => Promise<string> | string) {
    busy = true;
    error = "";
    try {
      next(await fn());
    } catch (e) {
      error = (e as Error).message;
    } finally {
      busy = false;
    }
  }
  function sync() {
    const s = step!;
    const p = proj!;
    const e = lib!;
    const fields = ticked.map((c) => c.field);
    void act(async () => {
      if (s.dir === "toLibrary") {
        // null clears a value in the library (undefined wouldn't be sent).
        const patch = Object.fromEntries(Object.entries(syncPatch(p, fields)).map(([k, v]) => [k, v === undefined ? null : v]));
        deviceLibrary.put(await api.devices.update(e.id, patch as never));
      } else if (!editor.apply((x) => void syncFromLibrary(x, e, fields))) throw new Error(`${e.name} couldn't be synced`);
      return `${name}: ${plural(fields.length, "change")} synced to ${toWhere}`;
    });
  }
  function createNew() {
    const s = step!;
    const p = proj!;
    const e = lib!;
    void act(async () => {
      if (s.dir === "toLibrary") {
        const made = await api.devices.add({ ...deviceFields(p), name: nextName(p.name, deviceLibrary.list.map((d) => d.name)) });
        deviceLibrary.put(made);
        return `${p.name}: put in the library as a new device, ${made.name}; the library's ${e.name} is as it was`;
      }
      let made = "";
      if (!editor.apply((x) => void (made = bringInAsNew(x, e).name))) throw new Error(`${e.name} couldn't be brought in`);
      return `${e.name}: brought in as a new device, ${made}; this project's ${proj!.name} is as it was`;
    });
  }
  function skip() {
    next(`${name}: skipped`);
  }
  function cancelRest() {
    const left = steps.slice(i).map((s) => (s.dir === "toLibrary" ? editor.project.devices?.find((d) => d.id === s.project)?.name : deviceLibrary.get(s.lib)?.name) ?? "?");
    done = [...done, ...left.map((n) => `${n}: left as it was`)];
    i = steps.length;
  }
</script>

<Modal title={step?.dir === "toLibrary" || (!step && steps[0]?.dir === "toLibrary") ? "Sync to the library" : "Sync to this project"} store="rundown" width={560} {onclose}>
  {#if step}
    {#if steps.length > 1}<p class="count">Device {i + 1} of {steps.length}</p>{/if}
    {#if !proj || !lib}
      <p class="hint">{name ?? "This device"} isn't on both sides any more: there's nothing to sync.</p>
      <div class="buttons"><button onclick={skip}>Skip this one</button></div>
    {:else}
      <p class="lead"><strong>{name}</strong> into {toWhere}{step.dir === "toProject" ? ", and everything here that has it" : ""}:</p>
      {#if step.dir === "toLibrary"}<p class="note">Other projects that have it will then differ from the library: each brings it in by hand, if it wants it.</p>{/if}
      {#if !changes.length}
        <p class="hint">The two are the same: there's nothing to change.</p>
      {:else}
        <div class="changes">
          {#each changes as c (c.field)}
            <label class="change" class:left={off.includes(c.field)}>
              <input type="checkbox" checked={!off.includes(c.field)} onchange={(ev) => (off = ev.currentTarget.checked ? off.filter((f) => f !== c.field) : [...off, c.field])} />
              <span class="field">{c.label}</span>
              <span class="from">{c.from}</span>
              <span class="arrow">→</span>
              <span class="to">{c.to}</span>
            </label>
          {/each}
        </div>
        <p class="hint">Untick a field to leave it as it is.</p>
      {/if}
      {#if error}<p class="error">{error}</p>{/if}
      <div class="buttons">
        <button class="primary" disabled={busy || !ticked.length} onclick={sync}>Sync {plural(ticked.length, "change")}</button>
        <button disabled={busy} onclick={skip}>Skip this one</button>
        <button disabled={busy} onclick={createNew} title={step.dir === "toLibrary" ? "Put this one in the library as a new device beside the old, with a serial of its own: nothing is overwritten" : "Bring the library's in as a new device beside this project's, with a serial of its own: nothing is overwritten"}>{step.dir === "toLibrary" ? "Create new" : "Bring in as new"}</button>
        <span class="grow"></span>
        <button disabled={busy} onclick={cancelRest}>{steps.length - i > 1 ? "Cancel the rest" : "Cancel"}</button>
      </div>
    {/if}
  {:else}
    <ul class="done">
      {#each done as d, k (k)}<li>{d}</li>{/each}
    </ul>
    <div class="buttons"><span class="grow"></span><button class="primary" onclick={onclose}>Close</button></div>
  {/if}
</Modal>

<style>
  .count {
    margin: 0 0 4px;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-3);
  }
  .lead {
    margin: 0 0 6px;
    font-size: 13px;
  }
  .note {
    margin: 0 0 8px;
    font-size: 12px;
    color: var(--warn);
  }
  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: 4px 0;
  }
  .error {
    color: var(--error);
    font-size: 12px;
  }
  .changes {
    border: 1px solid var(--line);
    border-radius: 5px;
    background: var(--panel);
    max-height: 320px;
    overflow-y: auto;
  }
  .change {
    display: grid;
    grid-template-columns: 20px 9.5em minmax(0, 1fr) 14px minmax(0, 1fr);
    gap: 6px;
    align-items: center;
    padding: 3px 8px;
    border-bottom: 1px solid var(--line);
    font-size: 12px;
  }
  .change.left {
    color: var(--text-3);
  }
  .change.left .to {
    text-decoration: line-through;
  }
  .field {
    font-weight: 600;
  }
  .from {
    color: var(--text-3);
  }
  .arrow {
    color: var(--text-3);
  }
  .to {
    font-weight: 500;
  }
  .from,
  .to {
    overflow-wrap: anywhere;
  }
  .buttons {
    display: flex;
    gap: 6px;
    margin-top: 10px;
    align-items: center;
  }
  .grow {
    flex: 1;
  }
  .done {
    margin: 0;
    padding-left: 18px;
    font-size: 13px;
  }
  .done li {
    margin: 3px 0;
  }
</style>
