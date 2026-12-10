<script lang="ts">
  import { api, type Status } from "../api";
  import { PAPERS, THEMES, paperColour, saveSettings, settings } from "../settings.svelte";
  import { benchList, KEY_BENCHES, PART_KEYS, partKeys, type KeyBench } from "../partkeys";

  /** Set what a number key picks on a workbench (v0.6 E20); kept for this browser. */
  function setKey(bench: KeyBench, i: number, key: string) {
    const keys = [...partKeys(bench, settings.partKeys)];
    keys[i] = key;
    settings.partKeys = { ...settings.partKeys, [bench]: keys };
    saveSettings();
  }
  import Modal from "./Modal.svelte";

  /**
   * Settings for this browser, and the Status page (design-v0.2 §10, §11):
   * what's running where, whether Claude is connected, how to connect it,
   * and Quit Ferrule.
   */
  let { onclose }: { onclose: () => void } = $props();

  let status = $state<Status | null>(null);
  let error = $state("");
  let stopped = $state(false);
  let copied = $state("");

  async function refresh() {
    try {
      status = await api.status();
      error = "";
    } catch (e) {
      error = (e as Error).message;
    }
  }
  // Keep the Claude line current while the window is open.
  $effect(() => {
    void refresh();
    const t = setInterval(refresh, 5000);
    return () => clearInterval(t);
  });

  const ago = (ms?: number) => {
    if (!ms) return "";
    const s = Math.round((Date.now() - ms) / 1000);
    return s < 60 ? `${s} s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : new Date(ms).toLocaleString();
  };
  /** This page reached from another computer: Claude there relays to this Ferrule by its address (A10). */
  const remote = !["localhost", "127.0.0.1", "[::1]", "::1"].includes(location.hostname);
  const desktopConfig = $derived(
    remote
      ? JSON.stringify({ mcpServers: { ferrule: { command: "C:\\path\\to\\ferrule.exe", args: ["--mcp", location.origin] } } }, null, 2)
      : status?.command
        ? JSON.stringify({ mcpServers: { ferrule: { command: status.command.command, args: status.command.args } } }, null, 2)
        : "",
  );
  const codeCommand = $derived(status ? `claude mcp add --transport http ferrule ${remote ? `${location.origin}/mcp` : status.mcpUrl}` : "");

  async function copy(what: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      copied = what;
      setTimeout(() => (copied = ""), 1500);
    } catch {
      /* the text can still be selected and copied by hand */
    }
  }

  async function quit() {
    if (!confirm("Quit Ferrule? Your work is saved. The server stops and this page won't respond until Ferrule is started again.")) return;
    try {
      await api.quit();
      stopped = true;
    } catch (e) {
      error = (e as Error).message;
    }
  }
</script>

<Modal title="Settings" store="settings" width={620} {onclose}>
  <h3>Drawing</h3>
  <label class="check">
    <input type="checkbox" bind:checked={settings.keepPlacing} onchange={saveSettings} />
    Keep placing until Esc (otherwise place one part, then back to Select)
  </label>
  <label class="row">
    Theme
    <select bind:value={settings.theme} onchange={saveSettings} title="The interface's colours; the sheet stays paper-coloured, the drawing black, and print and PDF are untouched">
      {#each THEMES as t (t.value)}<option value={t.value}>{t.label}</option>{/each}
    </select>
  </label>
  <label class="row">
    Buttons
    <select bind:value={settings.buttons} onchange={saveSettings}>
      <option value="labels">Labels</option>
      <option value="both">Labels and icons</option>
      <option value="icons">Icons (the name shows on hover)</option>
    </select>
  </label>
  <label class="row">
    Paper
    <select bind:value={settings.paper} onchange={saveSettings} title="The sheet's colour on screen, in either interface; print and PDF stay white">
      {#each PAPERS as p (p.value)}<option value={p.value}>{p.label}{p.value === "warm" ? " (the default)" : ""}</option>{/each}
      <option value="custom">Custom</option>
    </select>
    {#if settings.paper === "custom"}
      <input class="hex" placeholder="#e8e4da" bind:value={settings.paperCustom} oninput={saveSettings} title="A colour as #rrggbb" />
    {/if}
    <span class="swatch" style:background={paperColour(settings)}></span>
  </label>

  <h3>Part keys</h3>
  <p class="note">Keys 1 to 6 pick a part or tool from the list of the workbench that's open, ready to place. Each shows its number beside it in the list.</p>
  <table class="keys">
    <thead><tr><th>Key</th>{#each KEY_BENCHES as b (b.bench)}<th>{b.name}</th>{/each}</tr></thead>
    <tbody>
      {#each Array.from({ length: PART_KEYS }, (_, i) => i) as i (i)}
        <tr>
          <td class="k">{i + 1}</td>
          {#each KEY_BENCHES as b (b.bench)}
            <td>
              <select value={partKeys(b.bench, settings.partKeys)[i]} onchange={(e) => setKey(b.bench, i, e.currentTarget.value)}>
                {#each benchList(b.bench) as it (it.key)}<option value={it.key}>{it.name}</option>{/each}
              </select>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  <button class="reset" onclick={() => ((settings.partKeys = {}), saveSettings())}>Back to the first six in each list</button>

  <h3>Status</h3>
  {#if stopped}
    <p class="stopped">Ferrule has stopped. Start it again from ferrule.exe; this page can be closed.</p>
  {:else if error && !status}
    <p class="error">Can't reach Ferrule: {error}</p>
  {:else if status}
    <dl>
      <dt>Version</dt>
      <dd>{status.version}</dd>
      <dt>Projects folder</dt>
      <dd class="path">{status.projects}</dd>
      <dt>Address</dt>
      <dd class="path">{remote ? location.origin : status.address}</dd>
      <dt>Claude</dt>
      <dd>
        {#if status.mcp?.connectedAt}
          <span class="ok">●</span> Connected: {status.mcp.client} said hello {ago(status.mcp.connectedAt)}.
          {#if status.mcp.lastTool}Last tool: <code>{status.mcp.lastTool}</code>, {ago(status.mcp.lastAt)}.{/if}
        {:else}
          <span class="off">●</span> Not connected since Ferrule started.
        {/if}
      </dd>
    </dl>

    <h3>Connecting Claude</h3>
    <p class="hint">
      <strong>Claude Desktop:</strong> add this to <code>claude_desktop_config.json</code> (Settings → Developer → Edit config), then restart
      Claude Desktop.
      {#if remote}
        This Ferrule runs on another computer: put where <code>ferrule.exe</code> is on this one in place of the path. It relays Claude to this
        Ferrule by its address. Claude's views of a sheet and its PDF exports are made on that computer, and the PDFs are saved there.
      {:else}
        It uses this Ferrule if it's running, or starts one. From another computer, <code>ferrule.exe --mcp</code> takes this Ferrule's address.
      {/if}
    </p>
    <div class="code">
      <pre>{desktopConfig}</pre>
      <button onclick={() => copy("desktop", desktopConfig)}>{copied === "desktop" ? "Copied" : "Copy"}</button>
    </div>
    <p class="hint"><strong>Claude Code</strong> (or any client that speaks streamable HTTP), with Ferrule running:</p>
    <div class="code">
      <pre>{codeCommand}</pre>
      <button onclick={() => copy("code", codeCommand)}>{copied === "code" ? "Copied" : "Copy"}</button>
    </div>

    {#if status.canQuit && !remote}
      <div class="quit">
        <button class="danger" onclick={quit}>Quit Ferrule</button>
        <span class="hint">Stops the server cleanly. Closing its console window does the same.</span>
      </div>
    {/if}
  {/if}
</Modal>

<style>
  label.row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    margin: 6px 0;
  }
  h3 {
    font-size: 13px;
    margin: 14px 0 6px;
  }
  h3:first-child {
    margin-top: 2px;
  }
  label.check {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 13px;
    margin: 4px 0;
  }
  dl {
    display: grid;
    grid-template-columns: 9em 1fr;
    gap: 4px 10px;
    margin: 0;
    font-size: 13px;
  }
  dt {
    color: var(--text-2);
  }
  dd {
    margin: 0;
  }
  .path {
    font-family: ui-monospace, Consolas, monospace;
    font-size: 12px;
    word-break: break-all;
  }
  .ok {
    color: var(--good);
  }
  .off {
    color: var(--text-3);
  }
  .hint {
    font-size: 12px;
    color: var(--text-2);
    margin: 6px 0 4px;
  }
  .code {
    display: flex;
    gap: 6px;
    align-items: flex-start;
  }
  pre {
    flex: 1;
    margin: 0;
    padding: 6px 8px;
    background: var(--raised);
    border: 1px solid var(--line);
    border-radius: 4px;
    font-size: 12px;
    white-space: pre-wrap;
    word-break: break-all;
    user-select: all;
  }
  .quit {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-top: 16px;
  }
  .error,
  .stopped {
    font-size: 13px;
    color: var(--error);
  }
  .hex {
    width: 90px;
    font-family: monospace;
  }
  .swatch {
    display: inline-block;
    width: 22px;
    height: 16px;
    border: 1px solid var(--line-strong);
    border-radius: 3px;
    vertical-align: middle;
  }
  .keys {
    border-collapse: collapse;
    margin: 4px 0 6px;
    font-size: 12px;
  }
  .keys th {
    text-align: left;
    font-weight: 600;
    padding: 2px 6px;
  }
  .keys td {
    padding: 2px 6px;
  }
  .keys td.k {
    font-weight: 600;
    text-align: center;
  }
  .keys select {
    width: 160px;
  }
  .note {
    font-size: 12px;
    color: var(--text-3);
    margin: 0 0 4px;
  }
  .reset {
    font-size: 12px;
  }
</style>
