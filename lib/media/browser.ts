import { mediaLimits, MediaUserError, formatBytes } from "@/lib/media/limits";
import {
  extensionForMime,
  fitWithin,
  outputFormatForImage,
  planVideoBitrate,
  validateImageInput,
  validateVideoInput,
} from "@/lib/media/plan";

export { formatBytes };

function canvasHasAlpha(context: CanvasRenderingContext2D, width: number, height: number) {
  const stepX = Math.max(1, Math.floor(width / 24));
  const stepY = Math.max(1, Math.floor(height / 24));
  const image = context.getImageData(0, 0, width, height).data;
  for (let y = 0; y < height; y += stepY) {
    for (let x = 0; x < width; x += stepX) {
      const alpha = image[(y * width + x) * 4 + 3] ?? 255;
      if (alpha < 250) return true;
    }
  }
  return false;
}

async function blobFromCanvas(canvas: HTMLCanvasElement, type: string, quality: number) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  return blob;
}

export async function compressImageInBrowser(file: File) {
  const invalid = validateImageInput(file.size);
  if (invalid) throw new MediaUserError(invalid);

  let source: Blob = file;
  const name = file.name.toLowerCase();
  const looksHeic =
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    name.endsWith(".heic") ||
    name.endsWith(".heif");

  if (looksHeic) {
    try {
      const heic2any = (await import("heic2any")).default;
      const converted = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
      source = Array.isArray(converted) ? converted[0] : converted;
    } catch {
      throw new MediaUserError("No pudimos leer esta fotografía. Prueba exportándola como JPEG.");
    }
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  } catch {
    throw new MediaUserError("No pudimos leer esta fotografía. Prueba con otro archivo.");
  }

  const fitted = fitWithin(bitmap.width, bitmap.height, mediaLimits.image.maxEdge, mediaLimits.image.maxEdge);
  const canvas = document.createElement("canvas");
  canvas.width = fitted.width;
  canvas.height = fitted.height;
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) throw new MediaUserError("Hubo un problema al preparar la fotografía. Puedes intentarlo nuevamente.");
  context.drawImage(bitmap, 0, 0, fitted.width, fitted.height);
  bitmap.close();

  const mightHaveAlpha = file.type === "image/png" || file.type === "image/webp" || name.endsWith(".png") || name.endsWith(".webp");
  const hasAlpha = mightHaveAlpha && canvasHasAlpha(context, fitted.width, fitted.height);
  const mime = outputFormatForImage(hasAlpha);

  for (const quality of mediaLimits.image.qualitySteps) {
    let blob = await blobFromCanvas(canvas, mime, quality);
    if (!blob && mime === "image/webp") {
      if (hasAlpha) {
        throw new MediaUserError("No pudimos conservar la transparencia de esta imagen. Prueba con otro archivo.");
      }
      blob = await blobFromCanvas(canvas, "image/jpeg", quality);
    }
    if (!blob) continue;
    if (blob.size <= mediaLimits.image.maxOutputBytes) {
      const finalMime = blob.type || mime;
      return {
        file: new File([blob], `foto.${extensionForMime(finalMime)}`, { type: finalMime }),
        mimeType: finalMime,
        originalSize: file.size,
        finalSize: blob.size,
      };
    }
  }

  throw new MediaUserError(
    "Esta fotografía sigue siendo demasiado pesada después de prepararla. Prueba con otra imagen.",
  );
}

export async function readVideoDuration(file: File) {
  const { Input, ALL_FORMATS, BlobSource } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    return await input.computeDuration();
  } finally {
    input.dispose();
  }
}

export async function transcodeVideoInBrowser(
  file: File,
  range: { start: number; end: number },
  onProgress: (progress: number) => void,
) {
  const duration = range.end - range.start;
  const invalid = validateVideoInput(file.size, duration);
  if (invalid) throw new MediaUserError(invalid);

  const {
    Input,
    Output,
    Conversion,
    ALL_FORMATS,
    BlobSource,
    Mp4OutputFormat,
    BufferTarget,
    Quality,
  } = await import("mediabunny");

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new MediaUserError("No encontramos imagen en ese video.");
    const fitted = fitWithin(
      await track.getDisplayWidth(),
      await track.getDisplayHeight(),
      mediaLimits.video.maxWidth,
      mediaLimits.video.maxHeight,
    );
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "in-memory" }),
      target: new BufferTarget(),
    });
    const conversion = await Conversion.init({
      input,
      output,
      trim: { start: range.start, end: range.end },
      video: {
        codec: "avc",
        width: fitted.width,
        height: fitted.height,
        fit: "contain",
        forceTranscode: true,
        quality: new Quality({ bitrate: planVideoBitrate(duration) }),
        hardwareAcceleration: "prefer-hardware",
      },
      audio: {
        codec: "aac",
        forceTranscode: true,
        quality: new Quality({ bitrate: mediaLimits.video.audioBitrate }),
      },
    });

    if (!conversion.isValid) {
      throw new MediaUserError("Hubo un problema al procesar el archivo. Puedes intentarlo nuevamente.");
    }

    conversion.onProgress = onProgress;
    await conversion.execute();
    const buffer = output.target.buffer;
    if (!buffer) {
      throw new MediaUserError("Hubo un problema al procesar el archivo. Puedes intentarlo nuevamente.");
    }
    if (buffer.byteLength > mediaLimits.video.maxOutputBytes) {
      throw new MediaUserError("El video sigue siendo demasiado pesado. Prueba con un recorte más corto.");
    }
    return new File([buffer], "video.mp4", { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}
