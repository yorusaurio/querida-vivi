import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { compressImageBuffer } from "@/lib/media/node-pipeline";
import { mediaLimits } from "@/lib/media/limits";

describe("compresión de imágenes", () => {
  it("comprime un JPEG y conserva una resolución razonable", async () => {
    const noise = randomBytes(1400 * 1000 * 3);
    const input = await sharp(noise, { raw: { width: 1400, height: 1000, channels: 3 } })
      .jpeg({ quality: 95 })
      .toBuffer();
    const output = await compressImageBuffer(input, "image/jpeg");
    expect(output.mimeType).toBe("image/jpeg");
    expect(output.buffer.byteLength).toBeLessThan(input.byteLength);
    expect(Math.max(output.width, output.height)).toBeLessThanOrEqual(mediaLimits.image.maxEdge);
    expect(output.buffer.byteLength).toBeLessThanOrEqual(mediaLimits.image.maxOutputBytes);
  });

  it("conserva la transparencia de un PNG", async () => {
    const input = await sharp({
      create: { width: 64, height: 48, channels: 4, background: { r: 182, g: 35, b: 71, alpha: 0.2 } },
    })
      .png()
      .toBuffer();
    const output = await compressImageBuffer(input, "image/png");
    expect(output.mimeType).toBe("image/webp");
    const { data, info } = await sharp(output.buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(info.channels).toBe(4);
    expect(data[3]).toBeLessThan(250);
    expect(output.width).toBe(64);
    expect(output.height).toBe(48);
  });

  it("corrige la orientación EXIF", async () => {
    const portrait = await sharp({
      create: { width: 30, height: 80, channels: 3, background: { r: 80, g: 1, b: 21 } },
    })
      .jpeg()
      .toBuffer();
    const turned = await sharp(portrait).withMetadata({ orientation: 6 }).toBuffer();
    const output = await compressImageBuffer(turned, "image/jpeg");
    expect(output.width).toBe(80);
    expect(output.height).toBe(30);
  });

  it("no amplía una fotografía pequeña", async () => {
    const input = await sharp({
      create: { width: 320, height: 200, channels: 3, background: { r: 255, g: 249, b: 245 } },
    })
      .jpeg()
      .toBuffer();
    const output = await compressImageBuffer(input, "image/jpeg");
    expect(output.width).toBe(320);
    expect(output.height).toBe(200);
  });

  it("decodifica HEIC cuando el entorno puede generarlo", async () => {
    let heic: Buffer;
    try {
      heic = await sharp({
        create: { width: 40, height: 30, channels: 3, background: { r: 145, g: 15, b: 45 } },
      })
        .heif({ compression: "hevc" })
        .toBuffer();
    } catch {
      expect(sharp.format.heif?.input?.fileSuffix ?? []).not.toContain(".heic");
      return;
    }

    const output = await compressImageBuffer(heic, "image/heic");
    expect(output.width).toBe(40);
    expect(output.height).toBe(30);
    expect(["image/jpeg", "image/webp"]).toContain(output.mimeType);
  });
});
