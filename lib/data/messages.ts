import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";
import { catAvatarSrc, displayName } from "@/lib/profile";
import type { AppProfile } from "@/lib/auth/session";

export const pageSize = 12;

export function parsePage(value: string | undefined) {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1 || page > 10000) return 1;
  return page;
}

const messageColumns = "id, author_id, title, content, status, created_at, updated_at, published_at" as const;
const messageColumnsWithPaper =
  "id, author_id, title, content, status, created_at, updated_at, published_at, paper" as const;

function paperColumnMissing(message: string) {
  return /paper/i.test(message) && /column|schema cache|does not exist/i.test(message);
}
const attachmentColumns =
  "id, message_id, owner_id, file_name, mime_type, file_size, media_type, processing_status, original_size, original_mime_type, error_message, storage_bucket, storage_path, created_at";

export async function listOwnMessages(authorId: string, page: number) {
  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const selected = await supabase
    .from("messages")
    .select(messageColumnsWithPaper, { count: "exact" })
    .eq("author_id", authorId)
    .order("updated_at", { ascending: false })
    .range(from, to);

  if (selected.error && paperColumnMissing(selected.error.message)) {
    const plain = await supabase
      .from("messages")
      .select(messageColumns, { count: "exact" })
      .eq("author_id", authorId)
      .order("updated_at", { ascending: false })
      .range(from, to);
    if (plain.error) throw new Error("No pudimos cargar tus mensajes.");
    return {
      messages: (plain.data ?? []).map((row) => ({ ...row, paper: "ivory" })),
      count: plain.count ?? 0,
    };
  }

  if (selected.error) throw new Error("No pudimos cargar tus mensajes.");
  return { messages: selected.data ?? [], count: selected.count ?? 0 };
}

export async function getOwnMessage(authorId: string, messageId: string) {
  const supabase = await createClient();
  const message = await supabase
    .from("messages")
    .select(messageColumnsWithPaper)
    .eq("id", messageId)
    .eq("author_id", authorId)
    .maybeSingle();
  let row = message.data;
  if (message.error && paperColumnMissing(message.error.message)) {
    const plain = await supabase
      .from("messages")
      .select(messageColumns)
      .eq("id", messageId)
      .eq("author_id", authorId)
      .maybeSingle();
    if (plain.error) throw new Error("No pudimos abrir el mensaje.");
    row = plain.data ? { ...plain.data, paper: "ivory" } : null;
  } else if (message.error) {
    throw new Error("No pudimos abrir el mensaje.");
  }
  if (!row) return null;

  const attachments = await supabase
    .from("message_attachments")
    .select(attachmentColumns)
    .eq("message_id", messageId)
    .order("created_at", { ascending: true });

  return { message: row, attachments: attachments.data ?? [] };
}

export async function listPublishedMessages(page: number) {
  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const selected = await supabase
    .from("messages")
    .select(messageColumnsWithPaper, { count: "exact" })
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .range(from, to);

  if (selected.error && paperColumnMissing(selected.error.message)) {
    const plain = await supabase
      .from("messages")
      .select(messageColumns, { count: "exact" })
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .range(from, to);
    if (plain.error) throw new Error("No pudimos cargar los mensajes.");
    const messages = (plain.data ?? []).map((row) => ({ ...row, paper: "ivory" }));
    const authors = await loadAuthors(messages.map((message) => message.author_id));
    return { messages, count: plain.count ?? 0, authors };
  }

  if (selected.error) throw new Error("No pudimos cargar los mensajes.");
  const authors = await loadAuthors((selected.data ?? []).map((message) => message.author_id));
  return { messages: selected.data ?? [], count: selected.count ?? 0, authors };
}

const adminMessageColumns =
  "id, author_id, title, content, status, created_at, updated_at, published_at, paper" as const;
const adminMessageColumnsPlain =
  "id, author_id, title, content, status, created_at, updated_at, published_at" as const;

export async function listAdminMessages(
  page: number,
  status: "" | "draft" | "published" | "hidden",
  viewer: AppProfile,
) {
  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const selected = status
    ? await supabase
        .from("messages")
        .select(adminMessageColumns, { count: "exact" })
        .eq("status", status)
        .order("updated_at", { ascending: false })
        .range(from, to)
    : await supabase
        .from("messages")
        .select(adminMessageColumns, { count: "exact" })
        .order("updated_at", { ascending: false })
        .range(from, to);

  let rows = selected.data ?? [];
  let count = selected.count ?? 0;
  if (selected.error && paperColumnMissing(selected.error.message)) {
    const plain = status
      ? await supabase
          .from("messages")
          .select(adminMessageColumnsPlain, { count: "exact" })
          .eq("status", status)
          .order("updated_at", { ascending: false })
          .range(from, to)
      : await supabase
          .from("messages")
          .select(adminMessageColumnsPlain, { count: "exact" })
          .order("updated_at", { ascending: false })
          .range(from, to);
    if (plain.error) throw new Error("No pudimos cargar los mensajes.");
    rows = (plain.data ?? []).map((row) => ({ ...row, paper: "ivory" }));
    count = plain.count ?? 0;
  } else if (selected.error) {
    throw new Error("No pudimos cargar los mensajes.");
  }

  const authors = await loadAuthors(rows.map((message) => message.author_id));
  const ids = rows.map((message) => message.id);
  const attachments = ids.length
    ? await supabase
        .from("message_attachments")
        .select("id, message_id, owner_id, file_name, mime_type, media_type, processing_status, storage_bucket, storage_path")
        .in("message_id", ids)
        .order("created_at", { ascending: true })
    : { data: [], error: null };
  const files = attachments.error ? [] : (attachments.data ?? []);
  const urls = await signAttachments(files, viewer);
  const mediaByMessage = new Map<string, typeof files>();
  for (const file of files) {
    const group = mediaByMessage.get(file.message_id) ?? [];
    group.push(file);
    mediaByMessage.set(file.message_id, group);
  }

  return {
    count,
    messages: rows.map((message) => {
      const author = message.author_id ? authors.get(message.author_id) : undefined;
      return {
        ...message,
        authorName: author?.name ?? "Alguien cercano",
        authorImage: author?.image ?? null,
        media: (mediaByMessage.get(message.id) ?? []).map((file) => ({
          id: file.id,
          fileName: file.file_name,
          mimeType: file.mime_type,
          mediaType: file.media_type,
          processingStatus: file.processing_status,
          url: urls.get(file.id) ?? null,
        })),
      };
    }),
  };
}

export async function getPublishedPreview(messageId: string, viewer: AppProfile) {
  const supabase = await createClient();
  const selected = await supabase
    .from("message_attachments")
    .select("id, owner_id, file_name, mime_type, media_type, processing_status, storage_bucket, storage_path")
    .eq("message_id", messageId)
    .eq("processing_status", "ready")
    .order("created_at", { ascending: true });
  if (selected.error) return { images: [] as Array<{ id: string; src: string }>, hasVideo: false };

  const rows = selected.data ?? [];
  const urls = await signAttachments(rows, viewer);
  const images = rows
    .filter((item) => item.media_type === "image" && urls.has(item.id))
    .slice(0, 3)
    .map((item) => ({ id: item.id, src: urls.get(item.id) as string }));
  return {
    images,
    hasVideo: rows.some((item) => item.media_type === "video" && urls.has(item.id)),
  };
}

export async function getReadableMessage(messageId: string) {
  const supabase = await createClient();
  const message = await supabase.from("messages").select(messageColumnsWithPaper).eq("id", messageId).maybeSingle();
  let row = message.data;
  if (message.error && paperColumnMissing(message.error.message)) {
    const plain = await supabase.from("messages").select(messageColumns).eq("id", messageId).maybeSingle();
    if (plain.error) throw new Error("No pudimos abrir el mensaje.");
    row = plain.data ? { ...plain.data, paper: "ivory" } : null;
  } else if (message.error) {
    throw new Error("No pudimos abrir el mensaje.");
  }
  if (!row) return null;
  const attachments = await supabase
    .from("message_attachments")
    .select(attachmentColumns)
    .eq("message_id", messageId)
    .order("created_at", { ascending: true });
  const authors = await loadAuthors([row.author_id]);
  const author = authors.get(row.author_id);
  return {
    message: row,
    attachments: attachments.data ?? [],
    authorName: author?.name ?? "Alguien cercano",
    authorImage: author?.image ?? null,
  };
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

export type AuthorFace = {
  name: string;
  image: string | null;
};

async function loadAuthors(ids: Array<string | null>) {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const authors = new Map<string, AuthorFace>();
  if (unique.length === 0) return authors;
  const supabase = await createClient();
  const extended = await supabase.from("profiles").select("id, full_name, last_name, avatar").in("id", unique);
  const rows =
    extended.error && /last_name|avatar/i.test(extended.error.message)
      ? ((
          await supabase.from("profiles").select("id, full_name").in("id", unique)
        ).data ?? []).map((profile) => ({ ...profile, last_name: "", avatar: "" }))
      : (extended.data ?? []);
  const admin = hasServiceRole() ? createAdminClient() : null;

  await Promise.all(
    rows.map(async (profile) => {
      let image = catAvatarSrc(profile.avatar);
      if (!image && profile.avatar && admin) {
        const signed = await admin.storage.from("media").createSignedUrl(profile.avatar, 60 * 30);
        image = signed.data?.signedUrl ?? null;
      }
      authors.set(profile.id, { name: displayName(profile.full_name, profile.last_name), image });
    }),
  );
  return authors;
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
