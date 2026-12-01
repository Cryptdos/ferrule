/**
 * A device's picture is made small before it goes to the shared library
 * (v0.8 E14): its longer side at most 1024 px (never scaled up), stored as
 * WebP, or JPEG where the browser can't write WebP. The server has no image
 * library, so it's done here, on a canvas.
 */
export const PICTURE_MAX_PX = 1024;

/** The size a picture is drawn at: its longer side at most `max`, never larger than it is. */
export function smallSize(w: number, h: number, max = PICTURE_MAX_PX): [number, number] {
  const k = Math.min(1, max / Math.max(w, h, 1));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}

const toBlob = (c: HTMLCanvasElement, type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.85));

/** The picture made small, as a file ready to upload. A file that isn't a picture is refused with the reason. */
export async function smallPicture(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name}: pictures only (PNG, JPEG, WebP or GIF). Datasheets aren't kept in the library: the maker's site has the current one`);
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error(`${file.name} couldn't be read as a picture`);
  });
  const [w, h] = smallSize(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const stem = file.name.replace(/\.[^.]*$/, "") || "picture";
  let blob = await toBlob(c, "image/webp");
  if (blob?.type === "image/webp") return new File([blob], `${stem}.webp`, { type: "image/webp" });
  blob = await toBlob(c, "image/jpeg");
  if (!blob) throw new Error(`${file.name} couldn't be made small`);
  return new File([blob], `${stem}.jpg`, { type: "image/jpeg" });
}
