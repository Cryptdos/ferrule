# Building Ferrule

Everything needed to build Ferrule is in this repository. The only tool you install is [Bun](https://bun.sh), which fetches the rest (the libraries listed in `package.json`, pinned exactly by `bun.lock`). The drawing font ([osifont](https://github.com/hikikomori82/osifont)) is already in `src/web/fonts`.

From a fresh clone it's three commands to a working `ferrule.exe`:

```sh
bun install
bun run build:exe      # → dist/ferrule.exe
```

The rest of this page goes through it step by step.

## 1. Install the tools

You need **Git** (to get the code) and **Bun** (to build it). Ferrule is built and tested with one version of Bun, written in one place, `packageManager` in `package.json`, which CI and the published builds use too; a build made with another says so. Once you have any Bun, `bun run bun:check` says which is fixed, how to get that one, and whether there's a newer.

**Windows** (PowerShell):

```powershell
winget install Git.Git
powershell -c "irm bun.sh/install.ps1 | iex"
```

Close and reopen the terminal afterwards so `bun` is on the path. Check with `bun --version`.

**macOS / Linux:**

```sh
curl -fsSL https://bun.sh/install | bash
```

No Git? On the GitHub page, *Code → Download ZIP* gets the same files; unzip them and carry on from step 3 in that folder.

## 2. Get the code

```sh
git clone https://github.com/Cryptdos/ferrule.git
cd ferrule
```

## 3. Install the libraries

```sh
bun install
```

This downloads the libraries into `node_modules` (about 50 packages, a few seconds). Behind a company proxy, set `HTTPS_PROXY` first, e.g. `set HTTPS_PROXY=http://proxy:8080` on Windows.

## 4. Build the portable .exe

```sh
bun run build:exe
```

This builds the browser UI (Vite) into `dist/web`, then compiles the server, the UI and the wire router into one file, `dist/ferrule.exe` (about 120 MB; zipped, about 80 MB). It builds the Windows exe whatever system you're on, so a Mac or Linux machine can build it too. Only a build made on Windows gets the Ferrule icon (`src/web/logo/ferrule.ico`): Bun can only set an exe's icon there. CI builds on Windows, so its exe has it; built elsewhere, the exe works the same with Bun's default icon. For a build that runs on the machine you're on, for testing:

```sh
bun scripts/build-exe.ts --target linux   # → dist/ferrule-linux
bun scripts/build-exe.ts --target mac     # → dist/ferrule-mac (Apple silicon)
```

Copy `ferrule.exe` anywhere and double-click it. See the [README](../README.md#running-it) for what it does when it runs.

## Run from source instead

To run without building an exe (handy on Mac or Linux):

```sh
bun run build      # the browser UI, into dist/web
bun run start      # the server; your browser opens on http://127.0.0.1:4810/
```

Projects go in a `projects` folder in the current folder. Options: `--port 4810`, `--host 0.0.0.0`, `--projects <folder>`, `--no-open`.

## Working on Ferrule

```sh
bun run dev        # server with reload on :4810, plus Vite on :5173 (open this one)
bun run typecheck  # TypeScript and Svelte checks
bun run test       # the test suite, a worker to each processor (no browser needed)
bun run bun:check  # the Bun that's fixed, and whether there's a newer one
```

Where things are:

| Path | What |
|---|---|
| `src/core` | The model and everything that works on it: symbols, operations, numbering, routing, simulation, GA, checks. No UI. |
| `src/server` | Bun + Hono server: project files, the device library, PDF export, the MCP server. |
| `src/web` | The Svelte UI, drawing in SVG. |
| `src/bench` | The CP-01 example and the BMS-01 fixture, built entirely with Ferrule's own operations (each with its test). |
| `scripts` | Dev server, exe build, example builder. |
| `docs` | Design document, MCP guide, benchmark, this page. |

How it fits together, and why, is in the [design document](DESIGN.md).

## CI

Every push to `main` and every pull request runs the type checks, the tests and the UI build on GitHub Actions (`.github/workflows/ci.yml`), then builds `ferrule.exe` on Windows and `ferrule-linux` on Linux, and runs each end to end with `scripts/smoke-test.ts` (it starts the build on a scratch folder, creates and opens a project, adds the example and prints a sheet). Both are attached to the run as artifacts, `ferrule-windows` and `ferrule-linux`: open the run from the PR's *Checks* tab and download them from *Artifacts*.

## Publishing a build

Builds go on the repository's releases page, and only when asked for: nothing is published on a merge.

1. The version is in `package.json`, and every PR moves its last number on (`0.5.12` is the twelfth PR under 0.5). The exe prints it when it starts.
2. Run **Publish a build** (`.github/workflows/publish.yml`) by hand: *Actions → Publish a build → Run workflow*, picking the branch (normally `main`), or `gh workflow run publish.yml`. Tick *dry run* to build and check without publishing.
3. It runs the checks and tests, builds Windows and Linux at that commit, smoke-tests each, and publishes them as `v<version>`, **marked pre-release**, holding `ferrule-windows-v<version>.zip` and `ferrule-linux-v<version>`. It refuses a version that's already published.
4. A build becomes *the* release only by hand: on its releases page, *Edit*, untick *Set as a pre-release*, tick *Set as the latest release*. Builds are never deleted, so an older file can always be opened in the build it names.

## If something goes wrong

- **`bun` isn't recognised:** open a new terminal after installing Bun, or add `%USERPROFILE%\.bun\bin` to the path.
- **`bun install` can't reach the internet:** set `HTTPS_PROXY` (above), or build on a machine that can and copy the exe across.
- **Windows warns about the exe:** it isn't signed. *More info → Run anyway*. Some antivirus tools are wary of compiled single-file programs; building it yourself from this source is the answer to that.
- **PDF export fails:** it drives Microsoft Edge (or Chrome) in the background. Set `FERRULE_BROWSER` to the path of a Chromium-based browser if neither is found. *Print* in the app works without it.
- **Port 4810 in use:** start it with `--port 4811` (from a terminal: `ferrule.exe --port 4811`).

## Third-party parts

Ferrule's own code is in this repository. It builds on these, fetched by `bun install` or bundled as noted:

| Part | Licence | Used for |
|---|---|---|
| [osifont](https://github.com/hikikomori82/osifont) | LGPL-3 with font exception | The only font on drawings; bundled in `src/web/fonts` and embedded in PDFs |
| [libavoid-js](https://github.com/Aksem/libavoid-js) | LGPL-2.1-or-later | Wire routing (WebAssembly, loaded as a separate module) |
| [Hono](https://hono.dev) | MIT | The web server |
| [Svelte](https://svelte.dev) | MIT | The UI |
| [Vite](https://vite.dev) | MIT | Building the UI (build time only) |
| [Bun](https://bun.sh) | MIT | Runtime, and compiling the exe |
