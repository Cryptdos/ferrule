<script lang="ts">
  /** A file's name from its path, on Windows or anywhere else. */
  const fileOf = (path: string) => path.split(/[\\/]/).pop() ?? "";
  import { api, type ProjectSummary } from "../api";
  import FileBrowser from "./FileBrowser.svelte";
  import DeletedDialog from "./DeletedDialog.svelte";
  import BackupsDialog from "./BackupsDialog.svelte";
  import logo from "../logo/ferrule.svg";
  import SheetThumb from "./SheetThumb.svelte";
  import { inDevelopment } from "../../core/version";
  import { opening } from "../opening.svelte";
  import { update, watchUpdates } from "../updates.svelte";
  /** Which Ferrule this is (v0.8 E298): a page left open says which build it is. */
  let version = $state("");
  watchUpdates();
  void api.status().then((st) => (version = st.version)).catch(() => {});

  let { onopen }: { onopen: (id: string, name?: string) => Promise<void> } = $props();
  /** A file's name as it's said: without its ending. */
  const said = (path: string) => fileOf(path).replace(/\.ferrule$/i, "");

  let projects: ProjectSummary[] = $state([]);
  let loading = $state(true);
  let error = $state("");
  /** The new project's file name (v0.5 A17). */
  let name = $state("");
  /** A row asking for a name: a copy's (A8), or a new one for its file (A21). */
  let asking: { id: string; kind: "duplicate" | "rename"; value: string } | null = $state(null);
  let browsing = $state(false);
  let showDeleted = $state(false);
  /** The project whose backups are open (A12). */
  let backupsOf: ProjectSummary | null = $state(null);
  let uploader: HTMLInputElement | undefined = $state();
  /** The row whose ⋯ menu is open (v0.6 E23). */
  let menuOf: string | null = $state(null);
  /** When it was saved, as the row says it: 28 Nov 2026, 15:40. */
  const savedText = (iso: string) => {
    const d = new Date(iso);
    return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
  };

  /** A .ferrule file from this computer into the projects folder (A9). */
  async function upload() {
    const f = uploader?.files?.[0];
    if (uploader) uploader.value = "";
    if (!f) return;
    try {
      await api.upload(f.name, await f.text());
      await refresh();
    } catch (e) {
      error = (e as Error).message;
    }
  }

  async function openFile(path: string) {
    browsing = false;
    try {
      // Up from the click (v0.9 E210), here and below: what's waited on before it's opened is most of the wait.
      await opening.during(`Opening ${said(path)}…`, async () => onopen((await api.open(path)).id, said(path)));
    } catch (e) {
      error = (e as Error).message;
    }
  }

  async function del(p: ProjectSummary) {
    const what =
      p.where === "projects"
        ? `Delete "${p.name}"? Its file moves to the Deleted folder inside the projects folder, and Deleted projects… can restore it.`
        : `Delete the file for "${p.name}"?\n${p.path}\nIt moves to the Deleted folder inside the projects folder.`;
    if (!confirm(what)) return;
    try {
      await api.remove(p.id, true);
      await refresh();
    } catch (e) {
      error = (e as Error).message;
    }
  }

  async function forget(p: ProjectSummary) {
    try {
      await api.remove(p.id, false);
      await refresh();
    } catch (e) {
      error = (e as Error).message;
    }
  }

  /** A copy asks for its name: a copy is made for a reason, and its name says what (A8). */
  function duplicate(p: ProjectSummary) {
    asking = { id: p.id, kind: "duplicate", value: `${p.name} copy` };
  }
  /** A new name for the file, where it is (A21). */
  function rename(p: ProjectSummary) {
    asking = { id: p.id, kind: "rename", value: p.name };
  }
  /** Its box has the keyboard, its name picked to type over (v0.9 E833): it had to be clicked in first. */
  function ready(box: HTMLInputElement) {
    box.focus();
    box.select();
  }
  async function answer(e: SubmitEvent) {
    e.preventDefault();
    const a = asking;
    if (!a) return;
    try {
      if (a.kind === "duplicate") await api.duplicate(a.id, a.value.trim());
      else await api.rename(a.id, a.value.trim());
      asking = null;
      await refresh();
    } catch (err) {
      error = (err as Error).message;
    }
  }

  async function refresh() {
    loading = true;
    try {
      projects = await api.list();
      error = "";
    } catch (e) {
      error = (e as Error).message;
    } finally {
      loading = false;
    }
  }
  void refresh();

  /** The examples the server has (v0.8 E17), each a link on the example line with a few words on what it is. */
  const ABOUT: Record<string, string> = {
    "cp-01": "an air handling unit's control panel with a BMS controller",
    "db-01": "a three-phase distribution board",
    "cp-02": "a BMS control panel",
    "ks-01": "test cases, one theme a sheet, each saying what to check",
  };
  let examples: string[] = $state([]);
  fetch("/api/examples")
    .then((r) => (r.ok ? r.json() : []))
    .then((list: unknown) => (examples = Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []))
    .catch(() => {});

  async function example(name: string) {
    try {
      const what = name.toUpperCase();
      await opening.during(`Making ${what}…`, async () => {
        const res = await fetch(`/api/examples/${encodeURIComponent(name)}`, { method: "POST" });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? res.statusText);
        await onopen(body.id, what);
      });
    } catch (err) {
      error = (err as Error).message;
    }
  }

  let useLibrary = $state(true);

  async function create(e: SubmitEvent) {
    e.preventDefault();
    try {
      const what = name.trim();
      await opening.during(`Opening ${what}…`, async () => onopen((await api.create(what, useLibrary)).id, what));
    } catch (err) {
      error = (err as Error).message;
    }
  }
</script>

<!-- A row's ⋯ menu closes on a press outside it, Escape or a pick (v0.8 E304): on pointer-down, as every menu does. -->
<svelte:window
  onpointerdown={(e) => {
    if (menuOf && !(e.target as HTMLElement).closest(".more")) menuOf = null;
  }}
  onkeydown={(e) => {
    if (e.key !== "Escape") return;
    // Its windows too, as the editor's are, wherever the keyboard is (v0.9 E833): they'd to be clicked in first.
    if (menuOf) menuOf = null;
    else if (browsing) browsing = false;
    else if (showDeleted) showDeleted = false;
    else backupsOf = null;
  }}
/>
<div class="picker">
  <h1><img src={logo} alt="" width="40" height="40" /> Ferrule {#if version}<span class="ver" title="The version of Ferrule this page is from">{version}</span>{/if}</h1>
  {#if update.release}
    <p class="newer">You're not on the latest release: <a href={update.release.url} target="_blank" rel="noreferrer" title="Opens its page on GitHub">v{update.release.version} is out</a></p>
  {/if}
  {#if inDevelopment(version)}
    <!-- Before 1.0 a file may not open in a later build (R42, R43): said before anyone makes one, every time (v0.9 E81). -->
    <p class="dev" role="note">
      <strong>Ferrule is in development.</strong> A project saved in one build may not open in a later one: keep the build you made it with, and
      export a PDF of anything you need to keep.
    </p>
  {/if}
  <form onsubmit={create}>
    <input bind:value={name} placeholder="New project's file name" title="What you type is the file you get, capitals and spaces included (none of \ / : * ? &quot; < > |). Its title and the rest of the title block go in Project… once it's made" />
    <button type="submit" class="primary" disabled={!name.trim()}>Create project</button>
    <button type="button" onclick={() => (browsing = true)} title="Open a .ferrule file from any folder on the machine Ferrule runs on">Open file…</button>
    <button type="button" onclick={() => uploader?.click()} title="Add a .ferrule file from this computer to the projects folder">Upload…</button>
    <input type="file" accept=".ferrule" hidden bind:this={uploader} onchange={upload} />
  </form>
  <label class="uselib" title="The panel can take device sizes and pictures from the shared device library. Untick to start this project's device table from scratch.">
    <input type="checkbox" bind:checked={useLibrary} /> Use the shared device library for the panel
  </label>
  {#if examples.length}
    <!-- Each example, added as a fresh copy under its name (v0.8 E17); drawn entirely with Ferrule's own tools. -->
    <p class="example">
      Or add an example, drawn entirely with Ferrule's own tools:
      {#each examples as name, i (name)}<button class="link" onclick={() => example(name)}>{name.toUpperCase()}</button>{#if ABOUT[name]}&nbsp;({ABOUT[name]}){/if}{i < examples.length - 1 ? "; " : "."}{/each}
    </p>
  {/if}
  {#if error}<p class="error">{error}</p>{/if}
  {#if loading}
    <p>Loading…</p>
  {:else if projects.length === 0}
    <p class="muted">No projects yet.</p>
  {:else}
    <ul>
      {#each projects as p (p.id)}
        <!-- A project's row (v0.6 E23): sheet 1, its name, two lines of details, and one ⋯ menu. The path is the tooltip. -->
        <li>
          {#if p.error}
            <div class="open refused" title={p.path}>
              <SheetThumb id={p.id} modified={p.modified} />
              <div class="text">
                <strong>{p.name}</strong>
                <span>{p.error}</span>
              </div>
            </div>
          {:else}
            <button class="open" onclick={() => void onopen(p.id, p.name)} title={p.path}>
              <SheetThumb id={p.id} modified={p.modified} />
              <div class="text">
                <!-- Its title, and under it its file's name (v0.8 E188), so a copy and its original are told apart. -->
                <strong>{p.title || p.name}</strong>
                <span class="file">{fileOf(p.path) || p.name}</span>
                <span>{[p.panelName, p.client].filter(Boolean).join(" · ") || "\u00a0"}</span>
                <span>{[p.revision ? `Rev ${p.revision}` : "", `${p.pages} ${p.pages === 1 ? "sheet" : "sheets"}`, `saved ${savedText(p.modified)}`].filter(Boolean).join(" · ")}</span>
              </div>
            </button>
          {/if}
          <div class="more">
            <button class="dots" class:on={menuOf === p.id} title="Duplicate, rename, download, backups, delete" aria-haspopup="menu" aria-expanded={menuOf === p.id} onclick={() => (menuOf = menuOf === p.id ? null : p.id)}>⋯</button>
            {#if menuOf === p.id}
              <div class="menu" role="menu">
                {#if !p.error}
                  <button role="menuitem" onclick={() => ((menuOf = null), duplicate(p))} title="A copy in the projects folder, under a name you give it">Duplicate…</button>
                  <button role="menuitem" onclick={() => ((menuOf = null), rename(p))} title="Rename the project's file where it is">Rename…</button>
                  <a role="menuitem" class="button" href={`/api/projects/${encodeURIComponent(p.id)}/file`} download title="Download the .ferrule file" onclick={() => (menuOf = null)}>Download</a>
                  <button role="menuitem" onclick={() => ((menuOf = null), (backupsOf = p))} title="The dated copies taken as it's worked on, to restore one into a new project">Backups…</button>
                {/if}
                {#if p.where === "elsewhere"}
                  <button role="menuitem" onclick={() => ((menuOf = null), forget(p))} title="Take it off this list; the file stays where it is">Remove from list</button>
                {/if}
                <button role="menuitem" class="danger" onclick={() => ((menuOf = null), del(p))} title="Delete the project file (it moves to the Deleted folder)">Delete</button>
              </div>
            {/if}
          </div>
          {#if asking?.id === p.id}
            <form class="ask" onsubmit={answer}>
              <input bind:value={asking.value} use:ready onkeydown={(e) => e.key === "Escape" && (asking = null)} aria-label={asking.kind === "duplicate" ? "The copy's file name" : "The new file name"} />
              <button type="submit" class="primary">{asking.kind === "duplicate" ? "Make the copy" : "Rename"}</button>
              <button type="button" onclick={() => (asking = null)}>Cancel</button>
            </form>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  <p class="deleted-link"><button class="link" onclick={() => (showDeleted = true)} title="The projects that have been deleted, to restore or delete for good">Deleted projects…</button></p>
</div>
{#if backupsOf}
  <BackupsDialog project={backupsOf} onrestored={() => void refresh()} onclose={() => (backupsOf = null)} />
{/if}
{#if showDeleted}
  <DeletedDialog onrestored={() => void refresh()} onclose={() => (showDeleted = false)} />
{/if}
{#if browsing}
  <FileBrowser mode="open" onpick={(path) => void openFile(path)} onclose={() => (browsing = false)} />
{/if}

<style>
  .deleted-link {
    margin-top: 10px;
  }
  .text span.file {
    font-family: ui-monospace, monospace;
    font-size: 12px;
  }
  .ask {
    display: flex;
    flex-basis: 100%;
    order: 3;
    gap: 6px;
    align-items: center;
    margin: 0 0 4px;
  }
  .ask input {
    flex: 1;
  }
  .ask input {
    flex: 1;
  }
  .refused {
    opacity: 0.6;
    cursor: default;
  }
  .uselib {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--text-2);
    margin: -4px 0 10px;
  }
  .picker {
    max-width: 760px;
    margin: 48px auto;
    padding: 0 16px;
  }
  .newer {
    font-size: 13px;
    color: var(--text-2);
    margin: -6px 0 12px;
  }
  .newer a {
    color: var(--accent);
  }
  .dev {
    padding: 10px 14px;
    margin: 0 0 18px;
    border: 1px solid var(--warn);
    border-radius: 5px;
    background: var(--warn-bg);
    color: var(--text);
    font-size: 14px;
    line-height: 1.45;
  }
  .dev strong {
    color: var(--warn);
  }
  h1 {
    font-size: 22px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .ver {
    font-size: 12px;
    font-weight: normal;
    color: var(--text-3);
    align-self: flex-end;
    margin-bottom: 4px;
  }
  form {
    display: flex;
    gap: 8px;
    margin-bottom: 18px;
  }
  form input {
    flex: 1;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .open {
    width: 100%;
    text-align: left;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 10px;
    /* Every row the same height. */
    height: 84px;
    box-sizing: border-box;
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .text strong {
    font-size: 16px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .text span {
    font-size: 12px;
    color: var(--text-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: stretch;
    position: relative;
  }
  li .open {
    flex: 1;
    min-width: 0;
  }
  .more {
    position: relative;
    display: flex;
  }
  .dots {
    width: 34px;
    font-size: 18px;
    line-height: 1;
    padding: 0;
  }
  .dots.on {
    background: var(--picked);
    border-color: var(--accent);
  }
  .menu {
    position: absolute;
    right: 0;
    top: 100%;
    margin-top: 2px;
    z-index: 10;
    display: flex;
    flex-direction: column;
    min-width: 160px;
    padding: 4px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 5px;
    box-shadow: 0 6px 20px var(--shadow);
  }
  .menu button,
  .menu .button {
    text-align: left;
    border: none;
    background: none;
    padding: 5px 10px;
    font-size: 13px;
    border-radius: 3px;
  }
  .menu button:hover,
  .menu .button:hover {
    background: var(--raised);
  }
  .button {
    border: 1px solid var(--line);
    border-radius: 4px;
    text-decoration: none;
    color: inherit;
    text-align: center;
    background: var(--button);
  }
  .danger {
    color: var(--error);
  }
  .example {
    font-size: 13px;
    color: var(--text-2);
    margin: -8px 0 18px;
  }
  .error {
    color: var(--error);
  }
  .muted {
    color: var(--text-3);
  }
</style>
