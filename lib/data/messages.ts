import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";
import type { AppProfile } from "@/lib/auth/session";

export const pageSize = 12;

export function parsePage(value: string | undefined) {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1 || page > 10000) return 1;
  return page;
}

const messageColumns = "id, author_id, title, content, status, created_at, updated_at, published_at";
const attachmentColumns =
  "id, message_id, owner_id, file_name, mime_type, file_size, media_type, processing_status, original_size, original_mime_type, error_message, storage_bucket, storage_path, created_at";

export async function listOwnMessages(authorId: string, page: number) {
  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await supabase
    .from("messages")
    .select(messageColumns, { count: "exact" })
    .eq("author_id", authorId)
    .order("updated_at", { ascending: false })
    .range(from, to);

  if (error) throw new Error("No pudimos cargar tus mensajes.");
  return { messages: data ?? [], count: count ?? 0 };
}

export async function getOwnMessage(authorId: string, messageId: string) {
  const supabase = await createClient();
  const message = await supabase
    .from("messages")
    .select(messageColumns)
    .eq("id", messageId)
    .eq("author_id", authorId)
    .maybeSingle();
  if (message.error) throw new Error("No pudimos abrir el mensaje.");
  if (!message.data) return null;

  const attachments = await supabase
    .from("message_attachments")
    .select(attachmentColumns)
    .eq("message_id", messageId)
    .order("created_at", { ascending: true });

  return { message: message.data, attachments: attachments.data ?? [] };
}

export async function listPublishedMessages(page: number) {
  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await supabase
    .from("messages")
    .select(messageColumns, { count: "exact" })
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .range(from, to);

  if (error) throw new Error("No pudimos cargar los mensajes.");
  const authors = await loadAuthors((data ?? []).map((message) => message.author_id));
  return { messages: data ?? [], count: count ?? 0, authors };
}

export async function getReadableMessage(messageId: string) {
  const supabase = await createClient();
  const message = await supabase.from("messages").select(messageColumns).eq("id", messageId).maybeSingle();
  if (message.error) throw new Error("No pudimos abrir el mensaje.");
  if (!message.data) return null;
  const attachments = await supabase
    .from("message_attachments")
    .select(attachmentColumns)
    .eq("message_id", messageId)
    .order("created_at", { ascending: true });
  const authors = await loadAuthors([message.data.author_id]);
  return { message: message.data, attachments: attachments.data ?? [], authorName: authors.get(message.data.author_id) ?? "Alguien cercano" };
}

export async function getMessageNeighbors(publishedAt: string, messageId: string) {
  const supabase = await createClient();
  const previous = await supabase
    .from("messages")
    .select("id")
    .eq("status", "published")
    .lt("published_at", publishedAt)
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const next = await supabase
    .from("messages")
    .select("id")
    .eq("status", "published")
    .gt("published_at", publishedAt)
    .order("published_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return {
    previousId: previous.data?.id && previous.data.id !== messageId ? previous.data.id : null,
    nextId: next.data?.id && next.data.id !== messageId ? next.data.id : null,
  };
}

async function loadAuthors(ids: Array<string | null>) {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const names = new Map<string, string>();
  if (unique.length === 0) return names;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name").in("id", unique);
  for (const profile of data ?? []) names.set(profile.id, profile.full_name);
  return names;
}

export async function signAttachments(
  attachments: Array<{
    id: string;
    owner_id: string | null;
    storage_bucket: string;
    storage_path: string;
    processing_status: string;
  }>,
  viewer: AppProfile,
) {
  const urls = new Map<string, string>();
  const ready = attachments.filter((item) => item.processing_status === "ready");
  if (ready.length === 0) return urls;

  const supabase = await createClient();
  const admin = hasServiceRole() ? createAdminClient() : null;

  await Promise.all(
    ready.map(async (item) => {
      const client = item.owner_id === viewer.id ? supabase : admin;
      if (!client) return;
      const signed = await client.storage.from(item.storage_bucket).createSignedUrl(item.storage_path, 60 * 30);
      if (signed.data?.signedUrl) urls.set(item.id, signed.data.signedUrl);
    }),
  );

  return urls;
}
