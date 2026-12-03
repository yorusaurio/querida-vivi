import Link from "next/link";
import { Suspense } from "react";
import { ModerationControls } from "@/components/admin/controls";
import { PageShell } from "@/components/layout/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { pageSize, parsePage } from "@/lib/data/messages";
import { formatDay, messageStatusLabel, previewText } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { MessageStatus } from "@/lib/auth/access";

export const metadata = { title: "Moderación" };

const filters = [
  ["", "Todos"],
  ["published", "Publicados"],
  ["draft", "Borradores"],
  ["hidden", "Ocultos"],
] as const;

export default function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; estado?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminMessagesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminMessagesContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; estado?: string }>;
}) {
  await requireRole(["admin"]);
  const params = await searchParams;
  const page = parsePage(params.page);
  const estado = filters.some(([value]) => value === params.estado) ? params.estado ?? "" : "";
  const supabase = await createClient();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  let request = supabase
    .from("messages")
    .select("id, title, content, status, updated_at, author_id", { count: "exact" })
    .order("updated_at", { ascending: false });
  if (estado) request = request.eq("status", estado);
  const { data, count } = await request.range(from, to);

  return (
    <PageShell>
      <div className="mb-6 grid gap-2">
        <h1 className="font-serif text-4xl">Mensajes</h1>
        <p className="text-wine/70">Ocultar un mensaje lo retira del espacio de Vivi. Restaurar lo vuelve a mostrar.</p>
      </div>
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        {filters.map(([value, label]) => (
          <Link
            key={label}
            href={value ? `/admin/mensajes?estado=${value}` : "/admin/mensajes"}
            className="min-h-11 rounded-xl border border-wine/10 px-3 py-2"
          >
            {label}
          </Link>
        ))}
      </div>
      <ul className="grid gap-4">
        {(data ?? []).map((message) => (
          <li key={message.id} className="grid gap-3 rounded-2xl border border-wine/10 bg-white p-4">
            <div className="flex justify-between gap-3 text-sm text-wine/55">
              <span>{messageStatusLabel(message.status as MessageStatus)}</span>
              <span>{formatDay(message.updated_at)}</span>
            </div>
            <h2 className="font-serif text-2xl">{message.title || "Sin título"}</h2>
            <p className="text-wine/75">{previewText(message.content) || "Sin texto."}</p>
            <ModerationControls messageId={message.id} status={message.status} />
          </li>
        ))}
      </ul>
      {(data ?? []).length === 0 ? <p className="text-wine/60">No hay mensajes en esta vista.</p> : null}
      <Pagination
        page={page}
        count={count ?? 0}
        pageSize={pageSize}
        hrefFor={(next) => `/admin/mensajes?page=${next}${estado ? `&estado=${estado}` : ""}`}
      />
    </PageShell>
  );
}
