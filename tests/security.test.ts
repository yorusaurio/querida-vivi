import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const migration = readFileSync(join(root, "supabase/migrations/20261201120000_init.sql"), "utf8");

function walk(directory: string, found: string[] = []) {
  for (const entry of readdirSync(directory)) {
    if (entry === "node_modules" || entry === ".next") continue;
    const full = join(directory, entry);
    const info = statSync(full);
    if (info.isDirectory()) walk(full, found);
    else if (/\.(ts|tsx)$/.test(entry)) found.push(full);
  }
  return found;
}

describe("seguridad del esquema", () => {
  const tables = [
    "public.profiles",
    "public.messages",
    "public.message_attachments",
    "public.media_jobs",
    "public.reports",
    "public.admin_audit_logs",
    "public.rate_limit_events",
  ];

  it("activa RLS forzado y no abre las tablas privadas", () => {
    for (const table of tables) {
      expect(migration).toContain(`alter table ${table} enable row level security`);
      expect(migration).toContain(`alter table ${table} force row level security`);
    }
    expect(migration.toLowerCase()).not.toContain("using (true)");
    expect(migration.toLowerCase()).not.toContain("with check (true)");
    expect(migration).toContain("values (new.id, clean_name, coalesce(new.email, ''), 'participant', 'active')");
    expect(migration).not.toContain("raw_user_meta_data ->> 'role'");
  });

  it("no expone la clave de servicio en componentes de cliente", () => {
    const files = walk(root).filter((file) => !file.includes(`${join("tests")}`) && !file.includes(`${join("scripts")}`));
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      if (!source.includes('"use client"') && !source.includes("'use client'")) continue;
      expect(source).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
      expect(source).not.toContain("createAdminClient");
      expect(source).not.toContain("dangerouslySetInnerHTML");
    }
  });
});
