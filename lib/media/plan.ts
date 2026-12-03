import { mediaLimits } from "@/lib/media/limits";

export function fitWithin(width: number, height: number, maxWidth: number, maxHeight: number) {
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);
  const scale = Math.min(1, maxWidth / safeWidth, maxHeight / safeHeight);
  const fittedWidth = Math.max(2, Math.round((safeWidth * scale) / 2) * 2);
  const fittedHeight = Math.max(2, Math.round((safeHeight * scale) / 2) * 2);
  return { width: fittedWidth, height: fittedHeight, resized: scale < 1 };
}

export function planVideoBitrate(durationSeconds: number) {
  const duration = Math.max(durationSeconds, 1);
  const targetBits = mediaLimits.video.maxOutputBytes * 8 * 0.82;
  const videoBitrate = Math.round(targetBits / duration - mediaLimits.video.audioBitrate);
  return Math.min(
    mediaLimits.video.maxVideoBitrate,
    Math.max(mediaLimits.video.minVideoBitrate, videoBitrate),
  );
}

export function outputFormatForImage(hasAlpha: boolean) {
  return hasAlpha ? "image/webp" : "image/jpeg";
}

export function validateImageInput(bytes: number) {
  if (bytes <= 0) return "No pudimos leer la fotografía.";
  if (bytes > mediaLimits.image.maxInputBytes) {
    return "La fotografía supera el tamaño máximo de 50 MB.";
  }
  return null;
}

export function validateVideoInput(bytes: number, durationSeconds: number | null) {
  if (bytes <= 0) return "No pudimos leer el video.";
  if (bytes > mediaLimits.video.maxInputBytes) {
    return "El video supera el tamaño máximo de 500 MB.";
  }
  if (durationSeconds !== null && durationSeconds > mediaLimits.video.maxDurationSeconds + 0.2) {
    return "Tu video es demasiado largo. Puedes recortarlo o seleccionar una versión más corta.";
  }
  return null;
}

export function extensionForMime(mime: string) {
  if (mime === "image/webp") return "webp";
  if (mime === "image/png") return "png";
  if (mime === "image/jpeg") return "jpg";
  if (mime === "video/mp4") return "mp4";
  return "bin";
}

export function sniffMedia(bytes: Uint8Array) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const brand = String.fromCharCode(bytes[8] ?? 0, bytes[9] ?? 0, bytes[10] ?? 0, bytes[11] ?? 0);
    if (brand.startsWith("hei") || brand === "mif1" || brand === "msf1") return "image/heic";
    if (brand === "qt  ") return "video/quicktime";
    return "video/mp4";
  }
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return "video/webm";
  }
  return null;
}

export function buildFfmpegArgs(options: {
  inputPath: string;
  outputPath: string;
  crf: number;
  trimStart: number;
  trimEnd: number | null;
}) {
  const { maxWidth, maxHeight } = mediaLimits.video;
  const scale = [
    `scale='min(${maxWidth},iw)':'min(${maxHeight},ih)':force_original_aspect_ratio=decrease`,
    "scale=trunc(iw/2)*2:trunc(ih/2)*2",
  ].join(",");

  const args = ["-y", "-hide_banner"];
  if (options.trimStart > 0) args.push("-ss", options.trimStart.toFixed(2));
  args.push("-i", options.inputPath);
  if (options.trimEnd !== null) {
    const clip = Math.max(0, options.trimEnd - Math.max(options.trimStart, 0));
    args.push("-t", clip.toFixed(2));
  }
  args.push(
    "-vf",
    scale,
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    String(options.crf),
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-ac",
    "2",
    "-movflags",
    "+faststart",
    options.outputPath,
  );
  return args;
}
