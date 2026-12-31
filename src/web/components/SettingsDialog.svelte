<script lang="ts">
  import { api, type Status } from "../api";
  import { PAPERS, THEMES, paperColour, saveSettings, settings } from "../settings.svelte";
  import { FONTS } from "../uifont";
  import { update } from "../updates.svelte";
  import type { GridRow } from "../../core/grid";
  import { setSetting, settingsRows } from "../settingsrows";
  import Modal from "./Modal.svelte";
  import PropGrid from "./PropGrid.svelte";

  /**
   * Settings for this browser, and the Status page (design-v0.2 §10, §11): what's running where, whether Claude is
   * connected, how to connect it, and Quit Ferrule. A property list since v0.9 E855 (`settingsrows.ts`), as everything
   * else's settings are.
   */
  let { onclose }: { onclose: () => void } = $props();

  /** Only the faces this computer has (v0.9 E149); the one picked stays in the list wherever the page is opened. */
  const fonts = FONTS.filter((f) => f === settings.font || hasFont(f));
  function hasFont(name: string): boolean {
    const c = document.createElement("canvas").getContext("2d");
    if (!c) return true;
    const width = (font: string) => ((c.font = font), c.measureText("Terminal strip X1 · 0123456789 mmWW").width);
    return ["monospace", "serif"].some((base) => width(`40px "${name}", ${base}`) !== width(`40px ${base}`));
  }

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

  const rows = $derived(settingsRows({ settings, themes: THEMES, papers: PAPERS, paperNow: paperColour(settings), fonts, status, remote: remote ? location.origin : null, ...(update.release ? { release: update.release.version } : {}), ago }));
  function change(id: string, value: string) {
    setSetting(settings, id, value);
    saveSettings();
  }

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

<Modal title="Settings" store="settings" width={660} vh={82} fill {onclose}>
  <div class="sview">
    {#if stopped}
      <p class="stopped">Ferrule has stopped. Start it again from ferrule.exe; this page can be closed.</p>
    {:else if error && !status}
      <p class="error">Can't reach Ferrule: {error}</p>
    {/if}
    <div class="slist"><PropGrid rows={stopped ? rows.filter((r) => !["This Ferrule", "Claude"].includes(r.category)) : rows} onchange={change} onlink={(to) => to === "update" && update.release && window.open(update.release.url, "_blank", "noreferrer")} {held} label="Settings" /></div>
    {#if status?.canQuit && !remote && !stopped}
      <div class="quit">
        <button class="danger" onclick={quit}>Quit Ferrule</button>
        <span class="hint">Stops the server cleanly. Closing its console window does the same.</span>
      </div>
    {/if}
  </div>
</Modal>

<!-- What goes in Claude's own settings to connect it, to copy. -->
{#snippet held(r: GridRow)}
  <div class="connect">
    {#if r.id === "desktop"}
      <p class="hint">
        Add this to <code>claude_desktop_config.json</code> (Settings → Developer → Edit config), then restart Claude Desktop.
        {#if remote}
          This Ferrule runs on another computer: put where <code>ferrule.exe</code> is on this one in place of the path. It relays Claude to this
          Ferrule by its address. Claude's views of a sheet and its PDF exports are made on that computer, and the PDFs are saved there.
        {:else}
          It uses this Ferrule if it's running, or starts one. From another computer, <code>ferrule.exe --mcp</code> takes this Ferrule's address.
        {/if}
      </p>
      {@render code("desktop", desktopConfig)}
    {:else}
      <p class="hint">Claude Code, or any client that speaks streamable HTTP, with Ferrule running:</p>
      {@render code("code", codeCommand)}
    {/if}
  </div>
{/snippet}
{#snippet code(what: string, text: string)}
  <div class="code">
    <pre>{text}</pre>
    <button onclick={() => copy(what, text)}>{copied === what ? "Copied" : "Copy"}</button>
  </div>
{/snippet}

<style>
  .sview {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  .slist {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    overflow: hidden;
  }
  .slist > :global(*) {
    flex: 1;
    min-height: 0;
  }
  .connect {
    padding: 2px 6px 8px 18px;
  }
  .hint {
    font-size: 12px;
    color: var(--text-2);
    margin: 4px 0;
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
    margin-top: 12px;
  }
  .error,
  .stopped {
    margin: 0 0 8px;
    font-size: 13px;
    color: var(--error);
  }
</style>
