import { spawn } from "node:child_process";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import ffmpegPath from "ffmpeg-static";
import { probeDuration, transcodeVideoFile } from "@/lib/media/node-pipeline";
import { mediaLimits } from "@/lib/media/limits";

function run(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(ffmpegPath ?? "ffmpeg", args, { windowsHide: true });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr));
    });
  });
}

async function codecSummary(file: string) {
  return new Promise<string>((resolve) => {
    const child = spawn(ffmpegPath ?? "ffmpeg", ["-hide_banner", "-i", file], { windowsHide: true });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("close", () => resolve(stderr));
  });
}

describe("transcodificación de video", () => {
  it("convierte un MP4 a H.264 y AAC dentro del límite", async () => {
    expect(ffmpegPath).toBeTruthy();
    const directory = await mkdtemp(join(tmpdir(), "querida-vivi-video-"));
    const input = join(directory, "input.mp4");
    const output = join(directory, "output.mp4");
    try {
      await run([
        "-y",
        "-f",
        "lavfi",
        "-i",
        "testsrc=size=640x360:rate=24",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=440:sample_rate=44100",
        "-t",
        "1",
        "-shortest",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        input,
      ]);
      const result = await transcodeVideoFile(input, output);
      const summary = await codecSummary(output);
      expect(summary).toMatch(/Video: h264/i);
      expect(summary).toMatch(/Audio: aac/i);
      expect(result.bytes).toBeLessThanOrEqual(mediaLimits.video.maxOutputBytes);
      expect(result.bytes).toBe((await stat(output)).size);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("rechaza un video más largo de tres minutos", async () => {
    const directory = await mkdtemp(join(tmpdir(), "querida-vivi-long-"));
    const input = join(directory, "long.mp4");
    const output = join(directory, "out.mp4");
    try {
      await run([
        "-y",
        "-f",
        "lavfi",
        "-i",
        "color=c=black:s=160x120:r=1",
        "-t",
        "1",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        input,
      ]);
      const duration = await probeDuration(input);
      expect(duration).not.toBeNull();
      await expect(
        transcodeVideoFile(input, output, { trimStart: 0, trimEnd: 181 }),
      ).rejects.toThrow(/demasiado largo/);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("convierte un MOV HEVC cuando el codificador está disponible", async () => {
    const directory = await mkdtemp(join(tmpdir(), "querida-vivi-hevc-"));
    const input = join(directory, "clip.mov");
    const output = join(directory, "clip.mp4");
    try {
      try {
        await run([
          "-y",
          "-f",
          "lavfi",
          "-i",
          "testsrc=size=320x240:rate=15",
          "-t",
          "1",
          "-c:v",
          "libx265",
          "-pix_fmt",
          "yuv420p",
          "-tag:v",
          "hvc1",
          input,
        ]);
      } catch {
        return;
      }
      await transcodeVideoFile(input, output);
      const summary = await codecSummary(output);
      expect(summary).toMatch(/Video: h264/i);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
