import { describe, expect, it } from "vitest";
import { buildFfmpegArgs, fitWithin, planVideoBitrate, sniffMedia, validateImageInput, validateVideoInput } from "@/lib/media/plan";
import { mediaLimits } from "@/lib/media/limits";

describe("plan de medios", () => {
  it("no agranda imágenes pequeñas y limita las grandes", () => {
    expect(fitWithin(800, 600, 2560, 2560)).toMatchObject({ width: 800, height: 600, resized: false });
    const large = fitWithin(4000, 3000, 2560, 2560);
    expect(Math.max(large.width, large.height)).toBeLessThanOrEqual(2560);
    expect(large.resized).toBe(true);
  });

  it("rechaza entradas fuera de límite y videos largos", () => {
    expect(validateImageInput(mediaLimits.image.maxInputBytes + 1)).toMatch(/50 MB/);
    expect(validateVideoInput(1000, 181)).toMatch(/demasiado largo/);
    expect(validateVideoInput(mediaLimits.video.maxInputBytes + 1, 10)).toMatch(/500 MB/);
    expect(validateVideoInput(1000, 30)).toBeNull();
  });

  it("calcula un bitrate que cabe en el límite de salida", () => {
    const bitrate = planVideoBitrate(180);
    const estimated = ((bitrate + mediaLimits.video.audioBitrate) * 180) / 8;
    expect(estimated).toBeLessThan(mediaLimits.video.maxOutputBytes);
  });

  it("reconoce firmas de archivo y pide H.264", () => {
    expect(sniffMedia(Uint8Array.from([0xff, 0xd8, 0xff, 0x00]))).toBe("image/jpeg");
    expect(sniffMedia(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))).toBe("image/png");
    const args = buildFfmpegArgs({
      inputPath: "in.mov",
      outputPath: "out.mp4",
      crf: 23,
      trimStart: 1,
      trimEnd: 20,
    });
    expect(args).toContain("libx264");
    expect(args).toContain("aac");
    expect(args).toContain("-t");
  });
});
