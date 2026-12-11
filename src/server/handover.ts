/**
 * Starting Ferrule while another is running (v0.8 E298, ST-3). A different version running: the console stops and
 * asks. *Enter* closes that one (its *Quit Ferrule*, ST-2, asked for over its address) and starts this one on the
 * same port; *O* opens the running one and closes this window; *Esc* does nothing and closes this window. The same
 * version opens its page and closes, as before: that's how a lost page is reopened. Where no one can answer (started
 * with `--no-open`, or `--mcp`, or a console that isn't a terminal) it never waits for a key and behaves as before.
 */

/** What to do on finding a Ferrule already at the port. */
export type OnRunning = "relay" | "reopen" | "ask" | "leave";

export function onRunning(o: { running: string; self: string; open: boolean; mcp: boolean; terminal: boolean }): OnRunning {
  if (o.mcp) return "relay";
  if (!o.open) return "leave";
  if (o.running === o.self || !o.terminal) return "reopen";
  return "ask";
}

/** A key pressed at the question, as the answer it gives: Enter, O, Esc (or Ctrl+C), else null to wait on. */
export function answerOf(key: string): "replace" | "open" | "leave" | null {
  if (key === "\r" || key === "\n") return "replace";
  if (key === "o" || key === "O") return "open";
  if (key === "\u001b" || key === "\u0003") return "leave";
  return null;
}

/** What the running one says of itself (its `/api/status`), as far as it says it. */
export interface RunningInfo {
  version: string;
  address: string;
  projects?: string;
  exe?: string;
  canQuit: boolean;
}

/** The question, as the console shows it. */
export function questionText(r: RunningInfo, self: string): string {
  const rows = [
    `Ferrule ${self}`,
    "",
    "A Ferrule is already running on this computer:",
    `  version   ${r.version}  (this one is ${self})`,
    `  address   ${r.address}/`,
    ...(r.exe ? [`  exe       ${r.exe}`] : []),
    ...(r.projects ? [`  projects  ${r.projects}`] : []),
    "",
    r.canQuit ? "Enter  close that one and start this one" : "Enter  start this one (close its console window first: it's too old to be told)",
    "O      open the one that's running, and close this window",
    "Esc    do nothing, and close this window",
  ];
  return rows.join("\n");
}

/** Read what the running Ferrule says of itself; an older one may say less. */
export async function runningInfo(base: string, version: string): Promise<RunningInfo> {
  try {
    const res = await fetch(`${base}/api/status`, { signal: AbortSignal.timeout(1500) });
    const s = res.ok ? ((await res.json()) as { version?: string; projects?: string; command?: { command?: string } | null; canQuit?: boolean }) : {};
    return { version: s.version ?? version, address: base, projects: s.projects, exe: s.command?.command, canQuit: s.canQuit === true };
  } catch {
    return { version, address: base, canQuit: false };
  }
}

/** Ask the running one to quit; true when it said it would. */
export async function askToQuit(base: string): Promise<boolean> {
  try {
    const res = await fetch(`${base}/api/quit`, { method: "POST", signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

/** Wait for one key the question takes, from a console in raw mode. */
export function readAnswer(stdin: NodeJS.ReadStream): Promise<"replace" | "open" | "leave"> {
  return new Promise((done) => {
    stdin.setRawMode?.(true);
    stdin.resume();
    const on = (chunk: Buffer) => {
      const a = answerOf(chunk.toString("utf8").slice(0, 1));
      if (!a) return;
      stdin.off("data", on);
      stdin.setRawMode?.(false);
      stdin.pause();
      done(a);
    };
    stdin.on("data", on);
  });
}
