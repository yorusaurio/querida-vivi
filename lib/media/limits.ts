export const mediaLimits = {
  image: {
    maxInputBytes: 50 * 1024 * 1024,
    maxOutputBytes: 10 * 1024 * 1024,
    maxEdge: 2560,
    initialQuality: 0.85,
    qualitySteps: [0.85, 0.75, 0.65, 0.55],
    maxPerMessage: 10,
    inputMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
    outputMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
  video: {
    maxInputBytes: 500 * 1024 * 1024,
    maxOutputBytes: 100 * 1024 * 1024,
    maxWidth: 1920,
    maxHeight: 1080,
    maxDurationSeconds: 180,
    maxPerMessage: 1,
    audioBitrate: 128_000,
    maxVideoBitrate: 8_000_000,
    minVideoBitrate: 450_000,
    inputMimeTypes: ["video/mp4", "video/quicktime", "video/webm"],
    outputMimeType: "video/mp4",
  },
} as const;

export class MediaUserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaUserError";
  }
}

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
