import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRole } from "@/lib/env";

const windows = {
  register: { limit: 5, seconds: 60 * 60 },
  recover: { limit: 5, seconds: 60 * 60 },
  create_message: { limit: 30, seconds: 60 * 60 },
  upload: { limit: 40, seconds: 60 * 60 },
  report: { limit: 10, seconds: 60 * 60 },
  support: { limit: 12, seconds: 60 * 60 },
} as const;

export type RateAction = keyof typeof windows;

export function rateBucket(parts: string[]) {
  return createHash("sha256").update(["querida-vivi", ...parts].join("|")).digest("hex");
}

export async function getClientIp() {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return headerStore.get("x-real-ip")?.trim() || "unknown";
}

export async function enforceRateLimit(action: RateAction, bucket: string) {
  if (!hasServiceRole()) {
    return {
      ok: false as const,
      message: "La plataforma todavía no está conectada por completo.",
    };
  }

  const { limit, seconds } = windows[action];
  const admin = createAdminClient();
  const since = new Date(Date.now() - seconds * 1000).toISOString();
  const { count, error } = await admin
    .from("rate_limit_events")
    .select("id", { count: "exact", head: true })
    .eq("action", action)
    .eq("bucket", bucket)
    .gte("created_at", since);

  if (error || (count ?? 0) >= limit) {
    return {
      ok: false as const,
      message: "Has hecho demasiados intentos. Espera un momento e inténtalo otra vez.",
    };
  }

  const inserted = await admin.from("rate_limit_events").insert({ action, bucket });
  if (inserted.error) {
    return {
      ok: false as const,
      message: "No pudimos completar la acción. Inténtalo de nuevo en unos minutos.",
    };
  }

  return { ok: true as const };
}
