import { createClient } from "@supabase/supabase-js";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { transcodeVideoFile } from "../lib/media/node-pipeline";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("El worker necesita NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type JobRow = {
  id: string;
  attachment_id: string;
  owner_id: string;
  source_path: string;
  trim_start: number;
  trim_end: number | null;
  attempts: number;
};

async function claimJob(): Promise<JobRow | null> {
  const { data } = await supabase
    .from("media_jobs")
    .select("id, attachment_id, owner_id, source_path, trim_start, trim_end, attempts")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!data) return null;

  const claimed = await supabase
    .from("media_jobs")
    .update({ status: "processing", attempts: data.attempts + 1 })
    .eq("id", data.id)
    .eq("status", "pending")
    .select("id, attachment_id, owner_id, source_path, trim_start, trim_end, attempts")
    .maybeSingle();

  return claimed.data;
}

async function failJob(job: JobRow, message: string) {
  await supabase.from("media_jobs").update({ status: "failed", error_message: message }).eq("id", job.id);
  await supabase
    .from("message_attachments")
    .update({ processing_status: "failed", error_message: message })
    .eq("id", job.attachment_id);
}

async function sweepIncoming() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const listed = await supabase.storage.from("incoming").list("", { limit: 100 });
  for (const userFolder of listed.data ?? []) {
    const messages = await supabase.storage.from("incoming").list(userFolder.name, { limit: 100 });
    for (const messageFolder of messages.data ?? []) {
      const prefix = `${userFolder.name}/${messageFolder.name}`;
      const files = await supabase.storage.from("incoming").list(prefix, { limit: 100 });
      const stale = (files.data ?? [])
        .filter((file) => file.created_at && Date.parse(file.created_at) < cutoff)
        .map((file) => `${prefix}/${file.name}`);
      if (stale.length > 0) await supabase.storage.from("incoming").remove(stale);
    }
  }
}

async function processJob(job: JobRow) {
  const directory = await mkdtemp(join(tmpdir(), "querida-vivi-job-"));
  const sourcePath = join(directory, "source");
  const outputPath = join(directory, "ready.mp4");
  try {
    const downloaded = await supabase.storage.from("incoming").download(job.source_path);
    if (downloaded.error || !downloaded.data) {
      await failJob(job, "Hubo un problema al procesar el archivo. Puedes intentarlo nuevamente.");
      return;
    }
    const bytes = Buffer.from(await downloaded.data.arrayBuffer());
    await writeFile(sourcePath, bytes);
    const result = await transcodeVideoFile(sourcePath, outputPath, {
      trimStart: Number(job.trim_start) || 0,
      trimEnd: job.trim_end === null ? null : Number(job.trim_end),
    });
    const attachment = await supabase
      .from("message_attachments")
      .select("message_id")
      .eq("id", job.attachment_id)
      .maybeSingle();
    if (!attachment.data) {
      await failJob(job, "Hubo un problema al procesar el archivo. Puedes intentarlo nuevamente.");
      return;
    }
    const target = `${job.owner_id}/${attachment.data.message_id}/${job.attachment_id}.mp4`;
    const file = await readFile(outputPath);
    const uploaded = await supabase.storage.from("media").upload(target, file, {
      contentType: "video/mp4",
      upsert: true,
    });
    if (uploaded.error) {
      await failJob(job, "Hubo un problema al procesar el archivo. Puedes intentarlo nuevamente.");
      return;
    }
    await supabase
      .from("message_attachments")
      .update({
        storage_bucket: "media",
        storage_path: target,
        mime_type: "video/mp4",
        file_size: result.bytes,
        processing_status: "ready",
        error_message: null,
      })
      .eq("id", job.attachment_id);
    await supabase.from("media_jobs").update({ status: "ready", error_message: null }).eq("id", job.id);
    await supabase.storage.from("incoming").remove([job.source_path]);
    console.log(`Video listo: ${target} (${result.bytes} bytes)`);
  } catch (error) {
    const message =
      error instanceof Error && /demasiado largo|recorte|tamaño/i.test(error.message)
        ? error.message
        : "Hubo un problema al procesar el archivo. Puedes intentarlo nuevamente.";
    await failJob(job, message.slice(0, 300));
    console.error(message);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function loop() {
  await sweepIncoming().catch(() => undefined);
  const job = await claimJob();
  if (!job) return;
  await processJob(job);
}

const once = process.argv.includes("--once");

if (once) {
  await loop();
} else {
  console.log("Worker de video en marcha. Ctrl+C para detener.");
  for (;;) {
    await loop();
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}
