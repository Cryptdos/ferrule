/**
 * The shared device library: `library/devices/devices.json` beside the
 * projects folder, with each device's pictures in a folder of
 * its own (`library/devices/<id>/`).
 */
import { mkdir, readFile, rename, rm, unlink, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join } from "node:path";
import { randomBytes } from "node:crypto";
import { isSerial, newSerial, parseDeviceEntry, type DeviceEntry, type DeviceFile } from "../core/devices";
import { StorageError, slugify } from "./storage";
import { Turns } from "./turns";

const ID_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;
const FILE_RE = /^[\w][\w .()+-]{0,120}\.(png|jpe?g|webp|gif)$/i;
/** Pictures only (v0.8 E14): the browser makes them small before they come here, so this is only a guard. */
const MAX_FILE = 25 * 1024 * 1024;
const PICTURES_ONLY = "Pictures only: PNG, JPEG, WebP or GIF. Datasheets aren't kept in the library: the maker's site has the current one";

const FILE_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function parse(input: unknown, id?: string): DeviceEntry {
  try {
    return parseDeviceEntry(input, id);
  } catch (e) {
    throw new StorageError((e as Error).message);
  }
}

export class DeviceLibrary {
  private cache: DeviceEntry[] | null = null;
  /** One change at a time to the library's file (v0.9 E835): two at the same moment, and one was lost. */
  private turns = new Turns();
  constructor(readonly dir: string) {}

  private inTurn<T>(fn: () => Promise<T>): Promise<T> {
    return this.turns.take("", fn);
  }

  private get file(): string {
    return join(this.dir, "devices.json");
  }

  async list(): Promise<DeviceEntry[]> {
    if (this.cache) return this.cache;
    if (!existsSync(this.file)) return (this.cache = []);
    try {
      const data = JSON.parse(await readFile(this.file, "utf8"));
      const list: unknown[] = Array.isArray(data?.devices) ? data.devices : [];
      const out: DeviceEntry[] = [];
      let given = false;
      for (const d of list) {
        try {
          const e = parseDeviceEntry(d);
          if (!ID_RE.test(e.id) || out.some((x) => x.id === e.id)) continue;
          // Every device has a serial (v0.8 E114): one the library had without is given one, kept from then on.
          if (!e.serial || out.some((x) => x.serial === e.serial)) {
            e.serial = this.freshSerial(out);
            given = true;
          }
          out.push(e);
        } catch {
          // A broken entry is skipped, not fatal.
        }
      }
      if (given) await this.write(out);
      return (this.cache = out.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (e) {
      if (e instanceof StorageError) throw e;
      throw new StorageError("The device library file can't be read");
    }
  }

  private freshSerial(list: DeviceEntry[]): string {
    for (;;) {
      const s = newSerial();
      if (!list.some((d) => d.serial === s)) return s;
    }
  }

  private async write(list: DeviceEntry[]): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const tmp = this.file + ".tmp";
    await writeFile(tmp, JSON.stringify({ format: "ferrule-devices", version: 1, devices: list }, null, 1));
    await rename(tmp, this.file);
    this.cache = [...list].sort((a, b) => a.name.localeCompare(b.name));
  }

  async get(id: string): Promise<DeviceEntry> {
    const e = (await this.list()).find((d) => d.id === id);
    if (!e) throw new StorageError(`No device "${id}" in the library`, 404);
    return e;
  }

  add(input: unknown): Promise<DeviceEntry> {
    return this.inTurn(() => this.addNow(input));
  }

  private async addNow(input: unknown): Promise<DeviceEntry> {
    const list = await this.list();
    const e = parse(input);
    let id = slugify(`${e.name} ${e.part}`).slice(0, 60) || "device";
    if (list.some((d) => d.id === id)) id = `${id}-${randomBytes(2).toString("hex")}`;
    // A device sent from a project keeps its serial (v0.8 E114), unless the library has that serial already.
    const serial = isSerial(e.serial) && !list.some((d) => d.serial === e.serial) ? e.serial : this.freshSerial(list);
    const entry: DeviceEntry = { ...e, id, serial, files: [] };
    await this.write([...list, entry]);
    return entry;
  }

  update(id: string, input: unknown): Promise<DeviceEntry> {
    return this.inTurn(() => this.updateNow(id, input));
  }

  private async updateNow(id: string, input: unknown): Promise<DeviceEntry> {
    const list = await this.list();
    const old = await this.get(id);
    const e = parse({ ...old, ...(typeof input === "object" && input ? input : {}) }, id);
    // Its serial never changes: it's how a project's copy is matched to it.
    const entry: DeviceEntry = { ...e, serial: old.serial, files: old.files };
    await this.write(list.map((d) => (d.id === id ? entry : d)));
    return entry;
  }

  remove(id: string): Promise<void> {
    return this.inTurn(async () => {
      const list = await this.list();
      await this.get(id);
      await this.write(list.filter((d) => d.id !== id));
      await rm(join(this.dir, id), { recursive: true, force: true });
    });
  }

  private filePath(id: string, name: string): string {
    if (!ID_RE.test(id)) throw new StorageError("Invalid device id");
    if (!FILE_RE.test(name) || name.includes("..")) throw new StorageError(PICTURES_ONLY);
    return join(this.dir, id, name);
  }

  addFile(id: string, name: string, data: Uint8Array): Promise<DeviceEntry> {
    return this.inTurn(() => this.addFileNow(id, name, data));
  }

  private async addFileNow(id: string, name: string, data: Uint8Array): Promise<DeviceEntry> {
    const entry = await this.get(id);
    if (data.byteLength > MAX_FILE) throw new StorageError("That file is over 25 MB");
    const clean = name.replace(/[^\w .()+-]/g, "_").replace(/^[^\w]+/, "") || "file";
    const ext = extname(clean).toLowerCase();
    if (!FILE_TYPES[ext]) throw new StorageError(PICTURES_ONLY);
    // Keep names unique within the device.
    let final = clean;
    for (let i = 2; entry.files.some((f) => f.name === final); i++) final = `${clean.slice(0, -ext.length)} (${i})${ext}`;
    const path = this.filePath(id, final);
    await mkdir(join(this.dir, id), { recursive: true });
    await writeFile(path, data);
    const file: DeviceFile = { name: final, bytes: data.byteLength };
    return this.setFiles(id, [...entry.files, file]);
  }

  removeFile(id: string, name: string): Promise<DeviceEntry> {
    return this.inTurn(async () => {
      const entry = await this.get(id);
      await unlink(this.filePath(id, name)).catch(() => {});
      return this.setFiles(
        id,
        entry.files.filter((f) => f.name !== name),
      );
    });
  }

  private async setFiles(id: string, files: DeviceFile[]): Promise<DeviceEntry> {
    const list = await this.list();
    const entry = { ...(await this.get(id)), files };
    await this.write(list.map((d) => (d.id === id ? entry : d)));
    return entry;
  }

  async readFile(id: string, name: string): Promise<{ data: Uint8Array; type: string }> {
    await this.get(id);
    const path = this.filePath(id, name);
    if (!existsSync(path)) throw new StorageError("That file isn't there any more", 404);
    return { data: new Uint8Array(await readFile(path)), type: FILE_TYPES[extname(name).toLowerCase()] ?? "application/octet-stream" };
  }
}
