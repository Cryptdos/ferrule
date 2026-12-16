<script lang="ts">
  /**
   * The panel in 3D (v0.9 E18), to look at: each part a block of its size and depth on its surface (`panel3d`), the
   * walls translucent by a slider, the door shut or open; orbit, pan and zoom. Nothing's edited and nothing runs.
   * three.js is loaded only when this opens.
   */
  import { onDestroy } from "svelte";
  import { panel3d, type Block3d, type BlockKind } from "../../core/panel3d";
  import { panelPlate } from "../../core/panelview";
  import type { Editor } from "../editor.svelte";
  import Modal from "./Modal.svelte";

  let { editor, onclose }: { editor: Editor; onclose: () => void } = $props();

  /** The backplate whose panel it shows: the open surface's, else the first. */
  const plate = $derived((editor.page.surface ? panelPlate(editor.project, editor.page) : null) ?? editor.project.pages.find((p) => p.surface && p.ga?.view === "backplate") ?? null);
  const model = $derived(plate ? panel3d(editor.project, plate) : null);

  let walls = $state(0.15);
  let open = $state(false);
  let hover = $state("");
  let host: HTMLDivElement | undefined = $state();
  let failed = $state("");

  const COLOURS: Record<BlockKind, number> = { device: 0x9db4cc, rail: 0xc9ccd1, trunking: 0x8a8f96, earthbar: 0xc8814a, label: 0xf2f2ee, handle: 0x2b2d31, shaft: 0x55585e };
  /** The door's swing open, degrees. */
  const OPEN = 100;

  let stop: (() => void) | null = null;
  let setWalls: ((v: number) => void) | null = null;
  let setOpen: ((v: boolean) => void) | null = null;

  $effect(() => {
    if (!host || !model) return;
    const m = model;
    const el = host;
    let alive = true;
    void (async () => {
      try {
        const THREE = await import("three");
        const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
        if (!alive) return;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(window.devicePixelRatio);
        el.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        scene.add(new THREE.AmbientLight(0xffffff, 0.75));
        const sun = new THREE.DirectionalLight(0xffffff, 0.9);
        sun.position.set(0.6, 1, 1.2);
        scene.add(sun);
        // The enclosure's mm, centred: x across, y up (its y runs down), z out of the back.
        const root = new THREE.Group();
        root.position.set(-m.w / 2, m.h / 2, -m.d / 2);
        root.scale.set(1, -1, 1);
        scene.add(root);
        const box = (x: [number, number], y: [number, number], z: [number, number], colour: number, opts: { opacity?: number; dashed?: boolean; edges?: number } = {}) => {
          const g = new THREE.BoxGeometry(Math.max(0.5, x[1] - x[0]), Math.max(0.5, y[1] - y[0]), Math.max(0.5, z[1] - z[0]));
          const mat = new THREE.MeshLambertMaterial({ color: colour, transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1, side: THREE.DoubleSide, depthWrite: opts.opacity === undefined || opts.opacity > 0.6 });
          const mesh = new THREE.Mesh(g, mat);
          mesh.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
          const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), opts.dashed ? new THREE.LineDashedMaterial({ color: opts.edges ?? 0x333333, dashSize: 4, gapSize: 3 }) : new THREE.LineBasicMaterial({ color: opts.edges ?? 0x333333 }));
          if (opts.dashed) e.computeLineDistances();
          mesh.add(e);
          return { mesh, mat };
        };
        // The walls: back, the four sides, translucent; the backplate on the back.
        const wallMats: { opacity: number }[] = [];
        const T = 2;
        for (const [x, y, z] of [
          [[0, m.w], [0, m.h], [-T, 0]],
          [[-T, 0], [0, m.h], [0, m.d]],
          [[m.w, m.w + T], [0, m.h], [0, m.d]],
          [[0, m.w], [-T, 0], [0, m.d]],
          [[0, m.w], [m.h, m.h + T], [0, m.d]],
        ] as [number, number][][]) {
          const w = box(x as [number, number], y as [number, number], z as [number, number], 0xb8bec6, { opacity: walls, dashed: !m.depthSet, edges: 0x6b7280 });
          wallMats.push(w.mat);
          root.add(w.mesh);
        }
        const pr = m.plateRect;
        root.add(box([pr.x, pr.x + pr.w], [pr.y, pr.y + pr.h], [0, 2], 0xe4e6e9).mesh);
        const names = new Map<unknown, string>();
        const part = (b: Block3d) => {
          const { mesh } = box(b.x, b.y, b.z, COLOURS[b.kind], { dashed: b.guessed, ...(b.guessed ? { opacity: 0.55 } : {}) });
          names.set(mesh, b.guessed ? `${b.name} (no depth set: drawn at a stand-in)` : b.name);
          return mesh;
        };
        for (const b of m.blocks.filter((x) => !x.door)) root.add(part(b));
        // The door, hung from its hinge: its panel and what's on it, swung open about the hinge or shut.
        const pivot = new THREE.Group();
        root.add(pivot);
        if (m.door) {
          const hx = m.door.hinge === "left" ? m.door.x : m.door.x + m.door.w;
          pivot.position.set(hx, 0, m.d);
          const inner = new THREE.Group();
          inner.position.set(-hx, 0, -m.d);
          pivot.add(inner);
          const leaf = box([m.door.x, m.door.x + m.door.w], [m.door.y, m.door.y + m.door.h], [m.d, m.d + T], 0xb8bec6, { opacity: walls, edges: 0x6b7280 });
          wallMats.push(leaf.mat);
          inner.add(leaf.mesh);
          for (const b of m.blocks.filter((x) => x.door)) inner.add(part(b));
        }
        const swing = (o: boolean) => {
          const a = ((o ? OPEN : 0) * Math.PI) / 180;
          pivot.rotation.y = m.door?.hinge === "left" ? -a : a;
        };
        swing(open);
        const big = Math.max(m.w, m.h, m.d);
        const camera = new THREE.PerspectiveCamera(35, 1, 1, big * 20);
        camera.position.set(big * 0.9, big * 0.5, big * 2.2);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, 0, 0);
        controls.update();
        const ray = new THREE.Raycaster();
        const onMove = (e: PointerEvent) => {
          const r = renderer.domElement.getBoundingClientRect();
          ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
          const hit = ray.intersectObjects([...names.keys()] as InstanceType<typeof THREE.Object3D>[], false)[0];
          hover = hit ? (names.get(hit.object) ?? "") : "";
        };
        renderer.domElement.addEventListener("pointermove", onMove);
        const size = () => {
          const w = Math.max(200, el.clientWidth);
          const h = Math.max(200, el.clientHeight);
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        size();
        const ro = new ResizeObserver(size);
        ro.observe(el);
        let frame = 0;
        const loop = () => {
          frame = requestAnimationFrame(loop);
          controls.update();
          renderer.render(scene, camera);
        };
        loop();
        setWalls = (v) => wallMats.forEach((x) => (x.opacity = v));
        setOpen = swing;
        ready++;
        stop = () => {
          cancelAnimationFrame(frame);
          ro.disconnect();
          renderer.domElement.removeEventListener("pointermove", onMove);
          controls.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch (e) {
        failed = e instanceof Error ? e.message : String(e);
      }
    })();
    return () => {
      alive = false;
      stop?.();
      stop = null;
      setWalls = null;
      setOpen = null;
    };
  });
  // Read before the call, so each is followed whether or not the scene is up yet; `ready` brings them in once it is.
  let ready = $state(0);
  $effect(() => {
    const v = walls;
    void ready;
    setWalls?.(v);
  });
  $effect(() => {
    const o = open;
    void ready;
    setOpen?.(o);
  });
  onDestroy(() => stop?.());
</script>

<Modal title="Panel in 3D" store="panel-3d" {onclose} width={980}>
  {#if !model}
    <p class="hint">No backplate yet: add one with <em>Surface…</em> under ▾ in Sheets.</p>
  {:else}
    <div class="bar">
      <strong>{model.plate.title || "Backplate"}</strong>
      <span class="dim">{model.w} × {model.h} × {model.d} mm{model.depthSet ? "" : " (no depth set: drawn 250 mm deep, dashed)"}</span>
      <span class="grow"></span>
      {#if model.door}
        <span class="seg">
          <button class:active={!open} onclick={() => (open = false)}>Door shut</button>
          <button class:active={open} onclick={() => (open = true)}>Door open</button>
        </span>
      {/if}
      <label class="walls" title="How much of the walls and the door is seen">Walls <input type="range" min="0" max="1" step="0.05" bind:value={walls} /></label>
    </div>
    <div class="view" bind:this={host}></div>
    <p class="hint">{hover || "Drag to turn it, right-drag or Shift-drag to move it, scroll to zoom. A part with no depth set is drawn dashed at a stand-in depth. Nothing is edited here."}</p>
    {#if failed}<p class="hint warn">The 3D view couldn't start here: {failed}</p>{/if}
  {/if}
</Modal>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }
  .grow {
    flex: 1;
  }
  .dim {
    color: var(--text-3);
    font-size: 12px;
  }
  .seg {
    display: inline-flex;
  }
  .seg button {
    border-radius: 0;
  }
  .seg button:first-child {
    border-radius: 4px 0 0 4px;
  }
  .seg button:last-child {
    border-radius: 0 4px 4px 0;
  }
  .seg button.active {
    background: var(--picked);
    border-color: var(--accent);
    color: var(--accent);
  }
  .walls {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--text-2);
  }
  /* 560 px tall; in a window sized by its edges (v0.9 E71), as tall as the window lets it be. */
  .view {
    height: 560px;
    flex: 1 1 auto;
    min-height: 200px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--panel);
    overflow: hidden;
  }
  .hint {
    margin: 8px 0 0;
    font-size: 12px;
    color: var(--text-2);
  }
  .warn {
    color: var(--warn);
  }
</style>
