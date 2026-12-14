import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PdfError, headlessBrowserRenderer } from "./pdf";

// v0.8 E371: a browser whose first process hands on to another and ends before the PDF is
// written (as Edge can on Windows). Stood in for by a script: it ends at once, with code 0,
// and its child writes the file a moment later.
let dir = "";
let late = "";
let never = "";
const env = process.env.FERRULE_BROWSER;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "ferrule-pdf-test-"));
  const outOf = `out=""; for a in "$@"; do case "$a" in --print-to-pdf=*) out="\${a#--print-to-pdf=}";; esac; done`;
  late = join(dir, "late-browser.sh");
  await writeFile(late, `#!/bin/sh\n${outOf}\n( sleep 1; printf '%%PDF-1.4 late' > "$out.part"; mv "$out.part" "$out" ) &\nexit 0\n`);
  never = join(dir, "never-browser.sh");
  await writeFile(never, `#!/bin/sh\nexit 0\n`);
  await chmod(late, 0o755);
  await chmod(never, 0o755);
});

afterAll(async () => {
  if (env === undefined) delete process.env.FERRULE_BROWSER;
  else process.env.FERRULE_BROWSER = env;
  await rm(dir, { recursive: true, force: true });
});

describe.skipIf(process.platform === "win32")("E371: PDF export waits for the file", () => {
  test("a file written after the browser's first process ends is waited for", async () => {
    process.env.FERRULE_BROWSER = late;
    const bytes = await headlessBrowserRenderer(10_000).render("http://127.0.0.1:1/print/x?plates=1", "the label plates");
    expect(new TextDecoder().decode(bytes)).toBe("%PDF-1.4 late");
  });

  test("none written: the message says what was being made and carries the command, with --no-proxy-server", async () => {
    process.env.FERRULE_BROWSER = never;
    let err: unknown;
    try {
      await headlessBrowserRenderer(1_500).render("http://127.0.0.1:1/print/x?plates=1", "the label plates");
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(PdfError);
    const e = err as PdfError;
    expect(e.message).toContain("the label plates");
    expect(e.message).toContain("without writing a file");
    expect(e.command).toContain(never);
    expect(e.command).toContain("--no-proxy-server");
    // Runnable by hand afterwards: it writes to the temporary folder itself, not to Ferrule's, which is gone.
    expect(e.command).toContain(`--print-to-pdf=${join(tmpdir(), "ferrule-test.pdf")}`);
    expect(e.command).toContain(`--user-data-dir=${join(tmpdir(), "ferrule-pdf-test", "profile")}`);
    expect(e.command).toContain("http://127.0.0.1:1/print/x?plates=1");
  });
});
