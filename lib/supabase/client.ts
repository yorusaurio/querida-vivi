import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicKey, getSupabaseUrl, isSupabaseConfigured } from "@/lib/env";

export function createClient() {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase no está configurado");
  }

  return createBrowserClient(getSupabaseUrl(), getSupabasePublicKey());
}
