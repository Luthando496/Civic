/**
 * Turns an uploaded file into a safe, small WebP image.
 *
 * The browser already shrinks photos, but a browser can be bypassed, so the
 * server never trusts it. Here every file is decoded and drawn again from
 * scratch. That:
 *  - proves it is really an image (the file name and type are not believed),
 *  - removes hidden data such as GPS position and camera details (sharp keeps
 *    no metadata unless told to),
 *  - fixes sideways phone photos, and caps the size.
 * Only JPEG, PNG and WebP are accepted; GIF and SVG are refused.
 */
import sharp from "sharp";
/** Largest file we will even try to read. The browser sends far less. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);
const FULL_SIZE = 1600;
const THUMB_SIZE = 480;
/** Refuse "decompression bombs": tiny files that unpack to enormous pictures. */
const MAX_INPUT_PIXELS = 40_000_000;

export type ProcessedPhoto = {
  full: Buffer;
  thumbnail: Buffer;
  width: number;
  height: number;
};

export class PhotoRejected extends Error {}

function render(input: Buffer, size: number, quality: number) {
  return sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" })
    .rotate() // apply the camera's orientation, then drop the tag
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .webp({ quality })
    .toBuffer({ resolveWithObject: true });
}

export async function processPhoto(input: Buffer): Promise<ProcessedPhoto> {
  if (input.length === 0 || input.length > MAX_UPLOAD_BYTES) {
    throw new PhotoRejected("A photo is too large or empty.");
  }

  try {
    const { format } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    if (!format || !ALLOWED_FORMATS.has(format)) {
      throw new PhotoRejected("Photos must be JPEG, PNG or WebP.");
    }

    const [full, thumbnail] = await Promise.all([render(input, FULL_SIZE, 78), render(input, THUMB_SIZE, 70)]);
    return {
      full: full.data,
      thumbnail: thumbnail.data,
      width: full.info.width,
      height: full.info.height,
    };
  } catch (error) {
    if (error instanceof PhotoRejected) throw error;
    throw new PhotoRejected("A photo could not be read as an image.");
  }
}
