"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { mapDatabaseError } from "@/lib/errors";
import { hasServiceRole } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { AccountStatus, Role } from "@/lib/auth/access";

async function audit(
  action: string,
  targetType: "profile" | "message" | "report" | "attachment",
  targetId: string,
  metadata: Record<string, string | number | boolean | null> = {},
) {
  const supabase = await createClient();
  await supabase.rpc("log_admin_action", {
    p_action: action,
    p_target_type: targetType,
    p_target_id: targetId,
    p_metadata: metadata,
  });
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function setAccountStatus(userId: string, status: AccountStatus) {
  const admin = await requireRole(["admin"]);
  if (!isUuid(userId)) return { ok: false as const, message: "No encontramos a esa persona." };
  if (userId === admin.id && status !== "active") {
    return { ok: false as const, message: "No puedes suspender tu propia cuenta." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_status", {
    p_user_id: userId,
    p_status: status,
  });
  if (error) return { ok: false as const, message: mapDatabaseError(error.message) };

  if (hasServiceRole() && status !== "deleted") {
    const service = createAdminClient();
    await service.auth.admin.updateUserById(userId, {
      ban_duration: status === "active" ? "none" : "876600h",
    });
  }

  await audit(status === "active" ? "reactivate_account" : "suspend_account", "profile", userId, {
    status,
  });
  revalidatePath("/admin/usuarios");
  return {
    ok: true as const,
    message: status === "active" ? "Reactivamos la cuenta." : "Suspendimos la cuenta.",
  };
}

export async function setAccountRole(userId: string, role: Role) {
  const admin = await requireRole(["admin"]);
  if (!isUuid(userId)) return { ok: false as const, message: "No encontramos a esa persona." };
  if (userId === admin.id && role !== "admin") {
    return { ok: false as const, message: "No puedes quitarte el rol de administrador." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_role", {
    p_user_id: userId,
    p_role: role,
  });
  if (error) return { ok: false as const, message: mapDatabaseError(error.message) };
  await audit("set_role", "profile", userId, { role });
  revalidatePath("/admin/usuarios");
  return { ok: true as const, message: "Actualizamos el rol." };
}

export async function setMessageVisibility(messageId: string, status: "hidden" | "published") {
  await requireRole(["admin"]);
  if (!isUuid(messageId)) return { ok: false as const, message: "No encontramos ese mensaje." };
  const supabase = await createClient();
  const { error } = await supabase.from("messages").update({ status }).eq("id", messageId);
  if (error) return { ok: false as const, message: mapDatabaseError(error.message) };
  await audit(status === "hidden" ? "hide_message" : "restore_message", "message", messageId, { status });
  revalidatePath("/admin/mensajes");
  revalidatePath("/vivi");
  return {
    ok: true as const,
    message: status === "hidden" ? "Ocultamos el mensaje para Vivi." : "Vivi puede volver a leer el mensaje.",
  };
}

export async function adminDeleteMessage(messageId: string) {
  await requireRole(["admin"]);
  if (!isUuid(messageId) || !hasServiceRole()) {
    return { ok: false as const, message: "No pudimos eliminar el mensaje." };
  }
  const service = createAdminClient();
  const files = await service
    .from("message_attachments")
    .select("storage_bucket, storage_path")
    .eq("message_id", messageId);

  const byBucket = new Map<string, string[]>();
  for (const file of files.data ?? []) {
    const list = byBucket.get(file.storage_bucket) ?? [];
    list.push(file.storage_path);
    byBucket.set(file.storage_bucket, list);
  }
  for (const [bucket, paths] of byBucket) {
    await service.storage.from(bucket).remove(paths);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("messages").delete().eq("id", messageId);
  if (error) return { ok: false as const, message: "No pudimos eliminar el mensaje." };
  await audit("delete_message", "message", messageId);
  revalidatePath("/admin/mensajes");
  revalidatePath("/vivi");
  return { ok: true as const, message: "Eliminamos el mensaje." };
}

export async function deleteAccount(userId: string, deleteMessages: boolean) {
  const admin = await requireRole(["admin"]);
  if (!isUuid(userId) || !hasServiceRole()) {
    return { ok: false as const, message: "No pudimos eliminar la cuenta." };
  }
  if (userId === admin.id) {
    return { ok: false as const, message: "No puedes eliminar tu propia cuenta." };
  }

  const service = createAdminClient();
  if (deleteMessages) {
    const messages = await service.from("messages").select("id").eq("author_id", userId);
    const ids = (messages.data ?? []).map((message) => message.id);
    if (ids.length > 0) {
      const files = await service
        .from("message_attachments")
        .select("storage_bucket, storage_path")
        .in("message_id", ids);
      const byBucket = new Map<string, string[]>();
      for (const file of files.data ?? []) {
        const list = byBucket.get(file.storage_bucket) ?? [];
        list.push(file.storage_path);
        byBucket.set(file.storage_bucket, list);
      }
      for (const [bucket, paths] of byBucket) {
        await service.storage.from(bucket).remove(paths);
      }
      await service.from("messages").delete().in("id", ids);
    }
  }

  await audit("delete_account", "profile", userId, { deleteMessages });
  const removed = await service.auth.admin.deleteUser(userId);
  if (removed.error) {
    return { ok: false as const, message: "No pudimos eliminar la cuenta." };
  }

  revalidatePath("/admin/usuarios");
  revalidatePath("/vivi");
  return {
    ok: true as const,
    message: deleteMessages
      ? "Eliminamos la cuenta y sus mensajes."
      : "Eliminamos la cuenta y conservamos sus mensajes publicados.",
  };
}

export async function resolveReport(reportId: string, decision: "hide" | "dismiss") {
  await requireRole(["admin"]);
  if (!isUuid(reportId)) return { ok: false as const, message: "No encontramos ese reporte." };
  const supabase = await createClient();
  const report = await supabase
    .from("reports")
    .select("id, message_id, status")
    .eq("id", reportId)
    .maybeSingle();

  if (!report.data) return { ok: false as const, message: "No encontramos ese reporte." };

  if (decision === "hide") {
    const hidden = await setMessageVisibility(report.data.message_id, "hidden");
    if (!hidden.ok) return hidden;
  }

  const { error } = await supabase
    .from("reports")
    .update({
      status: decision === "hide" ? "resolved" : "dismissed",
      resolved_at: new Date().toISOString(),
    })
    .eq("id", reportId);

  if (error) return { ok: false as const, message: "No pudimos actualizar el reporte." };
  await audit(decision === "hide" ? "resolve_report" : "dismiss_report", "report", reportId, {
    messageId: report.data.message_id,
  });
  revalidatePath("/admin/reportes");
  return { ok: true as const, message: decision === "hide" ? "Ocultamos el mensaje reportado." : "Cerramos el reporte." };
}
