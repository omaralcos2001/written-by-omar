import { browserClient } from "./supabase-browser";
import { imageUrl } from "./env";

const MAX_SIDE = 2000;

/**
 * Shrinks a picture in the browser, then sends it straight to Supabase Storage.
 * Going direct avoids Vercel's limit on upload size.
 */
export async function uploadImage(file: File, folder: string) {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("That file couldn't be read as an image. Try a JPG, PNG or WebP.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string) =>
    new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.86));
  let blob = await toBlob("image/webp");
  if (blob?.type !== "image/webp") {
    // Safari can't write WebP. JPEG has no transparency, so put white behind it.
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    blob = await toBlob("image/jpeg");
  }
  if (!blob) throw new Error("That image couldn't be prepared for upload. Try a smaller one.");

  const path = `${folder}/${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await browserClient()
    .storage.from("images")
    .upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) {
    throw new Error("The image didn't upload. Check your connection, or sign in again, and retry.");
  }
  return { path, url: imageUrl(path), width, height };
}
