import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";
import { mediaLimits, MediaUserError } from "@/lib/media/limits";
import { buildFfmpegArgs, fitWithin, outputFormatForImage } from "@/lib/media/plan";

function ffmpegBinary() {
  if (!ffmpegPath) throw new MediaUserError("Hubo un problema al procesar el archivo. Puedes intentarlo nuevamente.");
  return ffmpegPath;
}

function runFfmpeg(args: string[]) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(ffmpegBinary(), args, { windowsHide: true });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(stderr);
      else reject(new Error(stderr || `ffmpeg terminó con código ${code}`));
    });
  });
}

export function readFfmpegDuration(stderr: string) {
  const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  return hours * 3600 + minutes * 60 + seconds;
}

export async function probeDuration(inputPath: string) {
  try {
    await runFfmpeg(["-hide_banner", "-i", inputPath]);
    return null;
  } catch (error) {
    const stderr = error instanceof Error ? error.message : "";
    return readFfmpegDuration(stderr);
  }
}

export async function transcodeVideoFile(
  inputPath: string,
  outputPath: string,
  options: { trimStart?: number; trimEnd?: number | null } = {},
) {
  const duration = await probeDuration(inputPath);
  const trimStart = options.trimStart ?? 0;
  const trimEnd = options.trimEnd ?? null;
  const clipDuration =
    duration === null ? null : (trimEnd ?? duration) - trimStart;

  if (clipDuration !== null && clipDuration > mediaLimits.video.maxDurationSeconds + 0.25) {
    throw new MediaUserError(
      "Tu video es demasiado largo. Puedes recortarlo o seleccionar una versión más corta.",
    );
  }

  const attempts = [23, 28, 32];
  let lastSize = Number.POSITIVE_INFINITY;

  for (const crf of attempts) {
    await runFfmpeg(
      buildFfmpegArgs({
        inputPath,
        outputPath,
        crf,
        trimStart,
        trimEnd,
      }),
    );
    lastSize = (await stat(outputPath)).size;
    if (lastSize <= mediaLimits.video.maxOutputBytes) {
      return { bytes: lastSize, durationSeconds: clipDuration };
    }
  }

  throw new MediaUserError(
    "No pudimos dejar el video en un tamaño adecuado. Prueba con un recorte más corto.",
  );
}

export async function compressImageBuffer(input: Buffer, sourceMime: string) {
  let source = input;
  if (sourceMime === "image/heic" || sourceMime === "image/heif") {
    const convert = (await import("heic-convert")).default;
    const decoded = await convert({
      buffer: source,
      format: "JPEG",
      quality: 0.92,
    });
    source = Buffer.from(decoded);
  }

  const metadata = await sharp(source, { failOn: "none" }).metadata();
  let width = metadata.width ?? 1;
  let height = metadata.height ?? 1;
  const orientation = metadata.orientation ?? 1;
  if (orientation >= 5 && orientation <= 8) {
    [width, height] = [height, width];
  }
  const hasAlpha = Boolean(metadata.hasAlpha);
  const fitted = fitWithin(width, height, mediaLimits.image.maxEdge, mediaLimits.image.maxEdge);
  const mime = outputFormatForImage(hasAlpha);

  for (const quality of mediaLimits.image.qualitySteps) {
    const percent = Math.round(quality * 100);
    const pipeline = sharp(source, { failOn: "none" }).rotate().resize({
      width: fitted.width,
      height: fitted.height,
      fit: "inside",
      withoutEnlargement: true,
    });
    const encoded =
      mime === "image/webp"
        ? pipeline.webp({ quality: percent, alphaQuality: 100 })
        : pipeline.jpeg({ quality: percent, mozjpeg: true });
    const buffer = await encoded.toBuffer();
    if (buffer.byteLength <= mediaLimits.image.maxOutputBytes || quality === mediaLimits.image.qualitySteps.at(-1)) {
      if (buffer.byteLength > mediaLimits.image.maxOutputBytes) {
        throw new MediaUserError(
          "Esta fotografía sigue siendo demasiado pesada después de prepararla. Prueba con otra imagen.",
        );
      }
      const outputMeta = await sharp(buffer).metadata();
      return {
        buffer,
        mimeType: mime,
        width: outputMeta.width ?? fitted.width,
        height: outputMeta.height ?? fitted.height,
      };
    }
  }

  throw new MediaUserError("Hubo un problema al preparar la fotografía. Puedes intentarlo nuevamente.");
}

export async function withTempDir<T>(callback: (directory: string) => Promise<T>) {
  const directory = await mkdtemp(join(tmpdir(), "querida-vivi-"));
  try {
    return await callback(directory);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function writeTemp(directory: string, name: string, data: Buffer) {
  const filePath = join(directory, name);
  await writeFile(filePath, data);
  return filePath;
}

export async function readTemp(filePath: string) {
  return readFile(filePath);
}
