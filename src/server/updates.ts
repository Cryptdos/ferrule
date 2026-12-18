/**
 * Whether a newer release of Ferrule is out (v0.9 E80). The server asks GitHub's releases at start and once an hour
 * while it runs, and keeps the newest release and the newest full one; which of the two counts is the browser's
 * (*Tell me about beta releases too*). No network, a refusal or a slow answer says nothing, keeps what's known and
 * waits for the next hour. Nothing of the user's is sent.
 */
export interface Release {
  /** As Ferrule says its own: `0.9.63`, no `v`. */
  version: string;
  /** The release's page on GitHub. */
  url: string;
}
/** The newest release newer than this Ferrule, of any kind and of the full ones; null where there's none. */
export interface Updates {
  any: Release | null;
  full: Release | null;
}

export const RELEASES = "https://api.github.com/repos/Cryptdos/ferrule/releases";
export const HOUR = 3600_000;

/** A version's numbers: `v0.9.63` is [0, 9, 63]; null for what isn't one (`dev`). */
function numbers(v: string): number[] | null {
  const m = /^v?(\d+(?:\.\d+)*)/.exec(v.trim());
  return m ? m[1]!.split(".").map(Number) : null;
}

/** Whether version `a` is newer than `b`; a Ferrule with no version of its own (`dev`) is never out of date. */
export function newer(a: string, b: string): boolean {
  const x = numbers(a);
  const y = numbers(b);
  if (!x || !y) return false;
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}

type Row = { tag_name?: unknown; html_url?: unknown; prerelease?: unknown; draft?: unknown };

/** The newest release in GitHub's answer, of any kind or of the full ones. */
export function newest(rows: unknown, fullOnly: boolean): Release | null {
  let best: Release | null = null;
  for (const r of Array.isArray(rows) ? (rows as Row[]) : []) {
    if (!r || r.draft || (fullOnly && r.prerelease)) continue;
    const tag = String(r.tag_name ?? "");
    const url = String(r.html_url ?? "");
    // Only a release's own page is ever linked to.
    if (!numbers(tag) || !url.startsWith("https://github.com/")) continue;
    const one = { version: tag.replace(/^v/, ""), url };
    if (!best || newer(one.version, best.version)) best = one;
  }
  return best;
}

export class UpdateCheck {
  private any: Release | null = null;
  private full: Release | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private version: string,
    private address = RELEASES,
    private get: (url: string, init: RequestInit) => Promise<Response> = fetch,
  ) {}

  /** Ask now and every hour; the timer never keeps Ferrule running by itself. An empty address asks nothing (the smoke test's). */
  start(every = HOUR): void {
    if (!this.address || this.timer) return;
    void this.check();
    this.timer = setInterval(() => void this.check(), every);
    (this.timer as { unref?: () => void }).unref?.();
  }
  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async check(): Promise<void> {
    const rows = await this.ask(`${this.address}?per_page=30`);
    if (rows === null) return;
    this.any = newest(rows, false);
    // The last full release may be further back than the latest thirty: GitHub has an address for it.
    this.full = newest(rows, true) ?? newest([await this.ask(`${this.address}/latest`)], true);
  }

  get updates(): Updates {
    const out = (r: Release | null) => (r && newer(r.version, this.version) ? r : null);
    return { any: out(this.any), full: out(this.full) };
  }

  private async ask(url: string): Promise<unknown> {
    try {
      const res = await this.get(url, { headers: { accept: "application/vnd.github+json", "user-agent": "Ferrule" }, signal: AbortSignal.timeout(10_000) });
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  }
}
