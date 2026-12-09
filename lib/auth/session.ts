import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { homeForRole, type AccountStatus, type Role } from "@/lib/auth/access";

export type AppProfile = {
  id: string;
  fullName: string;
  lastName: string;
  avatar: string;
  email: string;
  role: Role;
  status: AccountStatus;
  createdAt: string;
};

function isRole(value: string): value is Role {
  return value === "participant" || value === "admin" || value === "vivi";
}

function isStatus(value: string): value is AccountStatus {
  return value === "active" || value === "suspended" || value === "deleted";
}

export const getCurrentProfile = cache(async (): Promise<AppProfile | null> => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const extended = await supabase
    .from("profiles")
    .select("id, full_name, last_name, avatar, role, status, created_at")
    .eq("id", claims.sub)
    .maybeSingle();

  let profile = extended.data;
  if (extended.error && /last_name|avatar/i.test(extended.error.message)) {
    const basic = await supabase
      .from("profiles")
      .select("id, full_name, role, status, created_at")
      .eq("id", claims.sub)
      .maybeSingle();
    profile = basic.data ? { ...basic.data, last_name: "", avatar: "" } : null;
  }

  if (!profile || !isRole(profile.role) || !isStatus(profile.status)) return null;

  return {
    id: profile.id,
    fullName: profile.full_name,
    lastName: "last_name" in profile ? profile.last_name : "",
    avatar: "avatar" in profile ? profile.avatar : "",
    email: typeof claims.email === "string" ? claims.email : "",
    role: profile.role,
    status: profile.status,
    createdAt: profile.created_at,
  };
});

export async function requireUser() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.status !== "active") redirect("/cuenta-suspendida");
  return profile;
}

export async function requireRole(roles: Role[]) {
  const profile = await requireUser();
  if (!roles.includes(profile.role)) redirect(homeForRole(profile.role));
  return profile;
}
