/**
 * Shrinks a photo in the browser before it is sent, so a 6 MB phone photo does
 * not have to travel over mobile data. Drawing the picture onto a canvas and
 * saving it again also throws away the hidden data (GPS, camera details).
 *
 * This is a convenience only. The server re-checks and re-encodes everything.
 */
const MAX_SIDE = 1600;
const QUALITY = 0.8;

export async function compressPhoto(file: File): Promise<File> {
  // Throws for formats the browser cannot decode (for example HEIC in Chrome).
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
  if (!blob) throw new Error("Could not compress the photo.");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}
