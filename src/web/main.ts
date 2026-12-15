import { mount } from "svelte";
import App from "./App.svelte";
import { applyTheme } from "./settings.svelte";
import { installNumberWheel } from "./numberwheel";
import { Z } from "./layers";
import "./style.css";

// The print view is always light; the editor follows the setting.
if (!(window as { __FERRULE_PRINT__?: unknown }).__FERRULE_PRINT__) applyTheme();
installNumberWheel();
// One ladder of heights (v0.9 E64): --z-window, --z-popup, --z-overlay, --z-ask for the styles to read.
for (const [k, v] of Object.entries(Z)) document.documentElement.style.setProperty(`--z-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, String(v));
mount(App, { target: document.getElementById("app")! });
