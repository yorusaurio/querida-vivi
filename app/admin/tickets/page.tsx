import Link from "next/link";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { listAdminTickets } from "@/lib/data/tickets";
import { pageSize, parsePage } from "@/lib/data/messages";
import { formatDay } from "@/lib/format";
import { ticketCategories, ticketCategoryLabel, ticketStatusAdminLabel, ticketStatuses, type TicketCategory, type TicketStatus } from "@/lib/support";

export const metadata = { title: "Buzón" };

export default function AdminTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; categoria?: string; estado?: string; desde?: string; hasta?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminTicketsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminTicketsContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; categoria?: string; estado?: string; desde?: string; hasta?: string }>;
}) {
  await requireRole(["admin"]);
  const params = await searchParams;
  const page = parsePage(params.page);
  const query = (params.q ?? "").trim().slice(0, 80);
  const category = ticketCategories.includes(params.categoria as TicketCategory) ? (params.categoria as TicketCategory) : "";
  const status = ticketStatuses.includes(params.estado as TicketStatus) ? (params.estado as TicketStatus) : "";
  const from = isDay(params.desde) ? params.desde : "";
  const to = isDay(params.hasta) ? params.hasta : "";
  const result = await listAdminTickets({ page, pageSize, query, category, status, from, to });

  return (
    <PageShell>
      <div className="mb-6 grid gap-2">
        <h1 className="font-serif text-4xl">Buzón</h1>
        <p className="text-wine/70">Sugerencias, quejas y consultas de los participantes. No forman parte de las cartas para Vivi.</p>
        {result.pending > 0 ? (
          <p className="w-fit rounded-full border border-raspberry/30 bg-[#ffe4ec] px-3 py-1 text-sm text-raspberry">
            {result.pending} por revisar
          </p>
        ) : null}
      </div>
      {result.missing ? (
        <p>Falta aplicar el buzón en la base. Ejecuta supabase/migrations/20261209170000_support_tickets.sql en Supabase.</p>
      ) : (
        <>
          <form className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" action="/admin/tickets">
            <label className="grid gap-1 text-sm">
              Buscar
              <input name="q" defaultValue={query} className="min-h-11 rounded-xl border border-wine/15 px-3" />
            </label>
            <label className="grid gap-1 text-sm">
              Categoría
              <select name="categoria" defaultValue={category} className="min-h-11 rounded-xl border border-wine/15 px-3">
                <option value="">Todas</option>
                {ticketCategories.map((item) => (
                  <option key={item} value={item}>
                    {ticketCategoryLabel(item)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Estado
              <select name="estado" defaultValue={status} className="min-h-11 rounded-xl border border-wine/15 px-3">
                <option value="">Todos</option>
                {ticketStatuses.map((item) => (
                  <option key={item} value={item}>
                    {ticketStatusAdminLabel(item)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Desde
              <input type="date" name="desde" defaultValue={from} className="min-h-11 rounded-xl border border-wine/15 px-3" />
            </label>
            <label className="grid gap-1 text-sm">
              Hasta
              <input type="date" name="hasta" defaultValue={to} className="min-h-11 rounded-xl border border-wine/15 px-3" />
            </label>
            <button className="min-h-11 self-end rounded-xl bg-deep px-4 text-sm text-ivory" type="submit">
              Filtrar
            </button>
          </form>
          <ul className="grid gap-3">
            {result.tickets.map((ticket) => (
              <li key={ticket.id}>
                <Link href={`/admin/tickets/${ticket.id}`} className="grid gap-1 rounded-2xl border border-wine/10 bg-white px-4 py-3">
                  <span className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className={ticket.status === "open" ? "rounded-full bg-[#ffe4ec] px-2 py-0.5 text-raspberry" : "text-wine/60"}>
                      {ticketStatusAdminLabel(ticket.status)}
                    </span>
                    <span className="text-wine/50">{formatDay(ticket.createdAt)}</span>
                  </span>
                  <span className="font-serif text-2xl">{ticket.subject?.trim() || "Sin asunto"}</span>
                  <span className="text-sm text-wine/70">
                    {ticket.ownerName}
                    {ticket.ownerEmail ? ` · ${ticket.ownerEmail}` : ""} · {ticketCategoryLabel(ticket.category)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {result.tickets.length === 0 ? <p className="text-wine/60">No hay mensajes en esta vista.</p> : null}
          <Pagination
            page={page}
            count={result.count}
            pageSize={pageSize}
            hrefFor={(next) => {
              const search = new URLSearchParams();
              search.set("page", String(next));
              if (query) search.set("q", query);
              if (category) search.set("categoria", category);
              if (status) search.set("estado", status);
              if (from) search.set("desde", from);
              if (to) search.set("hasta", to);
              return `/admin/tickets?${search.toString()}`;
            }}
          />
        </>
      )}
    </PageShell>
  );
}

function isDay(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}
