import Link from "next/link";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { formatBytes } from "@/lib/media/limits";
import { displayName } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { formatDay } from "@/lib/format";

export const metadata = { title: "Administración" };

type Stats = {
  participants: number;
  accounts: number;
  messages: number;
  published: number;
  drafts: number;
  hidden: number;
  open_reports: number;
  storage_bytes: number;
  media_ready: number;
  media_pending: number;
  media_failed: number;
};

export default function AdminPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const statsResult = await supabase.rpc("admin_dashboard_stats");
  const stats = (statsResult.data ?? {}) as Partial<Stats>;
  const recentExtended = await supabase
    .from("profiles")
    .select("id, full_name, last_name, role, created_at")
    .order("created_at", { ascending: false })
    .limit(6);
  const recentPeople = recentExtended.error
    ? ((
        await supabase
          .from("profiles")
          .select("id, full_name, role, created_at")
          .order("created_at", { ascending: false })
          .limit(6)
      ).data ?? []
      ).map((person) => ({ ...person, last_name: "" }))
    : (recentExtended.data ?? []);
  const failures = await supabase
    .from("message_attachments")
    .select("id, file_name, error_message, updated_at")
    .eq("processing_status", "failed")
    .order("updated_at", { ascending: false })
    .limit(5);
  const audit = await supabase
    .from("admin_audit_logs")
    .select("id, action, target_type, created_at")
    .order("created_at", { ascending: false })
    .limit(8);

  const cards = [
    ["Participantes", stats.participants ?? 0],
    ["Mensajes", stats.messages ?? 0],
    ["Publicados", stats.published ?? 0],
    ["Borradores", stats.drafts ?? 0],
    ["Ocultos", stats.hidden ?? 0],
    ["Reportes abiertos", stats.open_reports ?? 0],
    ["Archivos listos", stats.media_ready ?? 0],
    ["Archivos en preparación", stats.media_pending ?? 0],
    ["Errores de archivos", stats.media_failed ?? 0],
  ];

  return (
    <PageShell>
      <div className="mb-8 grid gap-2">
        <h1 className="font-serif text-4xl">Administración</h1>
        <p className="text-wine/70">
          Los mensajes publicados llegan a Vivi sin aprobación. Desde aquí puedes intervenir si hace falta.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, value]) => (
          <article key={String(label)} className="rounded-2xl border border-wine/10 bg-white px-4 py-4">
            <p className="text-sm text-wine/55">{label}</p>
            <p className="mt-2 font-serif text-3xl">{value}</p>
          </article>
        ))}
        <article className="rounded-2xl border border-wine/10 bg-white px-4 py-4">
          <p className="text-sm text-wine/55">Almacenamiento</p>
          <p className="mt-2 font-serif text-3xl">{formatBytes(Number(stats.storage_bytes ?? 0))}</p>
        </article>
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl">Últimos registros</h2>
          <ul className="grid gap-2 text-sm">
            {recentPeople.map((person) => (
              <li key={person.id}>
                <Link href="/admin/usuarios">{displayName(person.full_name, person.last_name)}</Link>
                <span className="text-wine/50"> · {formatDay(person.created_at)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl">Errores recientes</h2>
          {(failures.data ?? []).length === 0 ? <p className="text-sm text-wine/60">No hay errores de procesamiento.</p> : null}
          <ul className="grid gap-2 text-sm">
            {(failures.data ?? []).map((file) => (
              <li key={file.id}>
                {file.file_name}
                <span className="block text-wine/55">{file.error_message}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl">Acciones recientes</h2>
          <ul className="grid gap-2 text-sm">
            {(audit.data ?? []).map((entry) => (
              <li key={entry.id}>
                {entry.action}
                <span className="text-wine/50"> · {formatDay(entry.created_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageShell>
  );
}
