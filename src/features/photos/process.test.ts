import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { PhotoRejected, processPhoto } from "./process";

const colour = { r: 200, g: 80, b: 40 };

async function jpegWithGps() {
  return sharp({ create: { width: 3000, height: 2000, channels: 3, background: colour } })
    .jpeg()
    .withExif({ IFD0: { Copyright: "private owner" }, IFD3: { GPSLatitudeRef: "S", GPSLongitudeRef: "E" } })
    .toBuffer();
}

describe("processPhoto", () => {
  it("shrinks a large photo and returns WebP", async () => {
    const result = await processPhoto(await jpegWithGps());
    const info = await sharp(result.full).metadata();
    expect(info.format).toBe("webp");
    expect(Math.max(info.width!, info.height!)).toBe(1600);
    expect(result.width).toBe(info.width);
    expect(Math.max((await sharp(result.thumbnail).metadata()).width!)).toBeLessThanOrEqual(480);
  });

  it("removes hidden metadata such as GPS and copyright", async () => {
    const original = await jpegWithGps();
    expect((await sharp(original).metadata()).exif).toBeDefined();
    const result = await processPhoto(original);
    expect((await sharp(result.full).metadata()).exif).toBeUndefined();
    expect((await sharp(result.thumbnail).metadata()).exif).toBeUndefined();
  });

  it("does not enlarge a small photo", async () => {
    const small = await sharp({ create: { width: 200, height: 100, channels: 3, background: colour } })
      .png()
      .toBuffer();
    expect((await processPhoto(small)).width).toBe(200);
  });

  it("refuses files that are not images", async () => {
    await expect(processPhoto(Buffer.from("<html>not a photo</html>"))).rejects.toBeInstanceOf(PhotoRejected);
  });

  it("refuses formats that are not on the list, such as GIF", async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: colour } })
      .gif()
      .toBuffer();
    await expect(processPhoto(gif)).rejects.toBeInstanceOf(PhotoRejected);
  });

  it("refuses empty and oversized input", async () => {
    await expect(processPhoto(Buffer.alloc(0))).rejects.toBeInstanceOf(PhotoRejected);
    await expect(processPhoto(Buffer.alloc(5 * 1024 * 1024))).rejects.toBeInstanceOf(PhotoRejected);
  });
});
