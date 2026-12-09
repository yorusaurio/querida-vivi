"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth/session";
import { canAuthorSetStatus } from "@/lib/auth/access";
import { mapDatabaseError } from "@/lib/errors";
import { isSupabaseConfigured } from "@/lib/env";
import { enforceRateLimit, rateBucket } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRole } from "@/lib/env";
import { fieldErrors, messageSchema } from "@/lib/validation/schemas";

function messageWriteError(raw: string) {
  if (/paper/i.test(raw) && /column|schema cache|does not exist|permission denied/i.test(raw)) {
    return "Falta aplicar el cambio de la base. Ejecuta supabase/migrations/20261209155000_letter_paper.sql en Supabase.";
  }
  return mapDatabaseError(raw);
}

async function requireActiveAuthor() {
  const profile = await getCurrentProfile();
  if (!profile) return { ok: false as const, message: "Tu sesión expiró. Vuelve a entrar." };
  if (profile.status !== "active") {
    return { ok: false as const, message: "Tu cuenta está suspendida." };
  }
  if (!isSupabaseConfigured()) {
    return { ok: false as const, message: "La plataforma todavía no está conectada." };
  }
  return { ok: true as const, profile };
}

export async function createMessage(input: unknown) {
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa el mensaje.", fieldErrors: fieldErrors(parsed.error) };
  }
  const author = await requireActiveAuthor();
  if (!author.ok) return author;

  const limited = await enforceRateLimit("create_message", rateBucket(["create_message", author.profile.id]));
  if (!limited.ok) return limited;

  const title = parsed.data.title?.trim() ? parsed.data.title.trim() : null;
  const content = parsed.data.content;
  if (parsed.data.intent === "published" && content.trim().length === 0) {
    return {
      ok: false as const,
      message: "Escribe algo antes de publicar, o guarda un borrador y añade una foto o un video.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("messages")
    .insert({
      author_id: author.profile.id,
      title,
      content,
      status: parsed.data.intent,
      paper: parsed.data.paper,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false as const, message: messageWriteError(error?.message ?? "") };
  }

  revalidatePath("/mis-mensajes");
  revalidatePath("/vivi");
  return { ok: true as const, id: data.id as string };
}

export async function updateMessage(messageId: string, input: unknown) {
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa el mensaje.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (!/^[0-9a-f-]{36}$/i.test(messageId)) {
    return { ok: false as const, message: "No encontramos ese mensaje." };
  }
  const author = await requireActiveAuthor();
  if (!author.ok) return author;

  const supabase = await createClient();
  const existing = await supabase
    .from("messages")
    .select("id, status, author_id")
    .eq("id", messageId)
    .maybeSingle();

  if (existing.error || !existing.data || existing.data.author_id !== author.profile.id) {
    return { ok: false as const, message: "No encontramos ese mensaje en tu cuenta." };
  }

  const current = existing.data.status as "draft" | "published" | "hidden";
  if (current !== "hidden" && !canAuthorSetStatus(current, parsed.data.intent, false)) {
    return { ok: false as const, message: "No pudimos cambiar el estado del mensaje." };
  }

  const nextStatus = current === "hidden" ? "hidden" : parsed.data.intent;
  const { error } = await supabase
    .from("messages")
    .update({
      title: parsed.data.title?.trim() ? parsed.data.title.trim() : null,
      content: parsed.data.content,
      status: nextStatus,
      paper: parsed.data.paper,
    })
    .eq("id", messageId)
    .eq("author_id", author.profile.id);

  if (error) return { ok: false as const, message: messageWriteError(error.message) };

  revalidatePath("/mis-mensajes");
  revalidatePath(`/mis-mensajes/${messageId}`);
  revalidatePath("/vivi");
  return {
    ok: true as const,
    message:
      current === "hidden"
        ? "Guardamos los cambios. El mensaje sigue oculto hasta que administración lo restaure."
        : nextStatus === "published"
          ? "Vivi ya puede leer tu mensaje."
          : "Guardamos los cambios.",
  };
}

async function removeStoredFiles(
  rows: Array<{ storage_bucket: string; storage_path: string }>,
  asOwner: boolean,
) {
  if (rows.length === 0) return;
  const client = asOwner ? await createClient() : createAdminClient();
  const byBucket = new Map<string, string[]>();
  for (const row of rows) {
    const list = byBucket.get(row.storage_bucket) ?? [];
    list.push(row.storage_path);
    byBucket.set(row.storage_bucket, list);
  }
  for (const [bucket, paths] of byBucket) {
    await client.storage.from(bucket).remove(paths);
  }
}

export async function deleteMessage(messageId: string) {
  const author = await requireActiveAuthor();
  if (!author.ok) return author;
  const supabase = await createClient();
  const attachments = await supabase
    .from("message_attachments")
    .select("storage_bucket, storage_path")
    .eq("message_id", messageId);

  if (attachments.data) {
    await removeStoredFiles(attachments.data, true);
  }

  const { error } = await supabase.from("messages").delete().eq("id", messageId).eq("author_id", author.profile.id);
  if (error) return { ok: false as const, message: "No pudimos eliminar el mensaje." };

  revalidatePath("/mis-mensajes");
  revalidatePath("/vivi");
  return { ok: true as const };
}

export async function deleteAttachment(attachmentId: string) {
  const author = await requireActiveAuthor();
  if (!author.ok) return author;
  const supabase = await createClient();
  const row = await supabase
    .from("message_attachments")
    .select("id, message_id, storage_bucket, storage_path, owner_id")
    .eq("id", attachmentId)
    .maybeSingle();

  if (row.error || !row.data || row.data.owner_id !== author.profile.id) {
    return { ok: false as const, message: "No encontramos ese archivo." };
  }

  await removeStoredFiles([row.data], true);
  const { error } = await supabase.from("message_attachments").delete().eq("id", attachmentId);
  if (error) return { ok: false as const, message: "No pudimos quitar el archivo." };

  revalidatePath(`/mis-mensajes/${row.data.message_id}`);
  return { ok: true as const };
}

export async function registerReadyAttachment(input: {
  messageId: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  mediaType: "image" | "video";
  originalSize: number;
  originalMimeType: string;
}) {
  const author = await requireActiveAuthor();
  if (!author.ok) return author;
  const limited = await enforceRateLimit("upload", rateBucket(["upload", author.profile.id]));
  if (!limited.ok) return limited;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("register_ready_attachment", {
    p_message_id: input.messageId,
    p_storage_path: input.storagePath,
    p_file_name: input.fileName,
    p_mime_type: input.mimeType,
    p_media_type: input.mediaType,
    p_original_size: input.originalSize,
    p_original_mime_type: input.originalMimeType,
  });

  if (error) return { ok: false as const, message: mapDatabaseError(error.message) };
  revalidatePath(`/mis-mensajes/${input.messageId}`);
  return { ok: true as const, id: data as string };
}

export async function queueVideoJob(input: {
  messageId: string;
  sourcePath: string;
  fileName: string;
  mimeType: string;
  originalSize: number;
  trimStart: number;
  trimEnd: number | null;
}) {
  const author = await requireActiveAuthor();
  if (!author.ok) return author;
  const limited = await enforceRateLimit("upload", rateBucket(["upload", author.profile.id]));
  if (!limited.ok) return limited;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_video_job", {
    p_message_id: input.messageId,
    p_source_path: input.sourcePath,
    p_file_name: input.fileName,
    p_mime_type: input.mimeType,
    p_original_size: input.originalSize,
    p_trim_start: input.trimStart,
    p_trim_end: input.trimEnd,
  });

  if (error) return { ok: false as const, message: mapDatabaseError(error.message) };
  revalidatePath(`/mis-mensajes/${input.messageId}`);
  return { ok: true as const, id: data as string };
}

export async function retryVideoJob(attachmentId: string) {
  const author = await requireActiveAuthor();
  if (!author.ok) return author;
  const supabase = await createClient();
  const { error } = await supabase.rpc("retry_media_job", { p_attachment_id: attachmentId });
  if (error) return { ok: false as const, message: mapDatabaseError(error.message) };
  revalidatePath("/mis-mensajes");
  return { ok: true as const, message: "Volvimos a poner el video en preparación." };
}

export async function createReport(input: unknown) {
  const { reportSchema, fieldErrors: errorsOf } = await import("@/lib/validation/schemas");
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa el reporte.", fieldErrors: errorsOf(parsed.error) };
  }
  const profile = await getCurrentProfile();
  if (!profile || profile.status !== "active" || (profile.role !== "vivi" && profile.role !== "admin")) {
    return { ok: false as const, message: "No puedes reportar este mensaje." };
  }
  const limited = await enforceRateLimit("report", rateBucket(["report", profile.id]));
  if (!limited.ok) return limited;

  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert({
    reporter_id: profile.id,
    message_id: parsed.data.messageId,
    reason: parsed.data.reason,
    description: parsed.data.description,
  });
  if (error) return { ok: false as const, message: "No pudimos enviar el reporte." };
  return { ok: true as const, message: "Recibimos tu reporte." };
}

export async function signedMediaUrl(attachmentId: string) {
  const profile = await getCurrentProfile();
  if (!profile || profile.status !== "active") return null;
  const supabase = await createClient();
  const row = await supabase
    .from("message_attachments")
    .select("storage_bucket, storage_path, processing_status, owner_id")
    .eq("id", attachmentId)
    .maybeSingle();

  if (!row.data || row.data.processing_status !== "ready") return null;

  if (row.data.owner_id === profile.id) {
    const signed = await supabase.storage.from(row.data.storage_bucket).createSignedUrl(row.data.storage_path, 60 * 30);
    return signed.data?.signedUrl ?? null;
  }

  if ((profile.role === "vivi" || profile.role === "admin") && hasServiceRole()) {
    const admin = createAdminClient();
    const signed = await admin.storage.from(row.data.storage_bucket).createSignedUrl(row.data.storage_path, 60 * 30);
    return signed.data?.signedUrl ?? null;
  }

  return null;
}
