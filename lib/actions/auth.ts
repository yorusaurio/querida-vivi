"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/env";
import { isStoredAvatar } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { resolvePostLoginPath } from "@/lib/auth/access";
import { mapAuthError } from "@/lib/errors";
import { enforceRateLimit, getClientIp, rateBucket } from "@/lib/rate-limit";
import {
  fieldErrors,
  loginSchema,
  profileSchema,
  recoverySchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/schemas";

const offline = {
  ok: false as const,
  message: "La plataforma todavía no está conectada. Revisa la configuración de Supabase.",
};

async function requestOrigin() {
  const headerStore = await headers();
  const host = (headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "localhost:3000")
    .split(",")[0]
    ?.trim()
    .toLowerCase();
  const forwardedProto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : host?.startsWith("localhost") || host?.startsWith("127.0.0.1")
        ? "http"
        : "https";
  if (!host || !/^[a-z0-9.-]+(?::\d+)?$/.test(host)) return "http://localhost:3000";
  return `${proto}://${host}`;
}

export async function signUp(input: unknown) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa los datos del registro.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (!isSupabaseConfigured()) return offline;

  const ip = await getClientIp();
  const limited = await enforceRateLimit("register", rateBucket(["register", ip]));
  if (!limited.ok) return limited;

  const supabase = await createClient();
  const site = await requestOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName, last_name: parsed.data.lastName },
      emailRedirectTo: `${site}/auth/callback?next=/mis-mensajes`,
    },
  });

  if (error) return { ok: false as const, message: mapAuthError(error.message) };

  if (!data.session) {
    return {
      ok: true as const,
      message: "Revisa tu correo para confirmar la cuenta. Después podrás entrar y escribirle a Vivi.",
    };
  }

  redirect("/mis-mensajes");
}

export async function signIn(input: unknown) {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa el correo y la contraseña.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (!isSupabaseConfigured()) return offline;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) return { ok: false as const, message: mapAuthError(error.message) };

  const profile = await getCurrentProfile();
  if (!profile) {
    await supabase.auth.signOut();
    return { ok: false as const, message: "No pudimos abrir tu sesión. Inténtalo de nuevo." };
  }
  if (profile.status !== "active") redirect("/cuenta-suspendida");
  redirect(resolvePostLoginPath(profile.role, parsed.data.next));
}

export async function requestPasswordReset(input: unknown) {
  const parsed = recoverySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Escribe un correo válido.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (!isSupabaseConfigured()) return offline;

  const ip = await getClientIp();
  const limited = await enforceRateLimit("recover", rateBucket(["recover", ip]));
  if (!limited.ok) return limited;

  const supabase = await createClient();
  const site = await requestOrigin();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${site}/auth/callback?next=/restablecer-contrasena`,
  });

  return {
    ok: true as const,
    message: "Si hay una cuenta con ese correo, te enviamos un enlace para restablecer la contraseña.",
  };
}

export async function updatePassword(input: unknown) {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa la nueva contraseña.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (!isSupabaseConfigured()) return offline;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    return { ok: false as const, message: "El enlace ya no es válido. Solicita uno nuevo." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false as const, message: mapAuthError(error.message) };

  const profile = await getCurrentProfile();
  redirect(profile ? resolvePostLoginPath(profile.role, null) : "/login");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function updateProfile(input: unknown) {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, message: "Revisa tu nombre y tu apellido.", fieldErrors: fieldErrors(parsed.error) };
  }
  if (!isSupabaseConfigured()) return offline;

  const profile = await getCurrentProfile();
  if (!profile) return { ok: false as const, message: "Tu sesión expiró. Vuelve a entrar." };
  if (profile.status !== "active") {
    return { ok: false as const, message: "Tu cuenta está suspendida." };
  }
  if (parsed.data.avatar.includes("/") && !isStoredAvatar(profile.id, parsed.data.avatar)) {
    return { ok: false as const, message: "La foto elegida no es válida." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      last_name: parsed.data.lastName,
      avatar: parsed.data.avatar,
    })
    .eq("id", profile.id);

  if (error) {
    if (/last_name|avatar|column/i.test(error.message)) {
      return {
        ok: false as const,
        message: "Falta aplicar el cambio de la base. Ejecuta supabase/migrations/20261202221000_profile_details.sql en Supabase.",
      };
    }
    return { ok: false as const, message: "No pudimos guardar tu perfil." };
  }
  return { ok: true as const, message: "Guardamos tu perfil." };
}
