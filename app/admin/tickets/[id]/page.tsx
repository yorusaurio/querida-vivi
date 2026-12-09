import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TicketReply } from "@/components/admin/ticket-reply";
import { PageShell } from "@/components/layout/page-shell";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { getAdminTicket } from "@/lib/data/tickets";
import { formatDate } from "@/lib/format";
import { ticketCategoryLabel, ticketStatusAdminLabel } from "@/lib/support";

export const metadata = { title: "Mensaje del buzón" };

export default function AdminTicketPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminTicketContent params={params} />
    </Suspense>
  );
}

async function AdminTicketContent({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin"]);
  const { id } = await params;
  const result = await getAdminTicket(id);
  if (result.missing) {
    return (
      <PageShell width="reading">
        <p>Falta aplicar el buzón en la base. Ejecuta supabase/migrations/20261209170000_support_tickets.sql en Supabase.</p>
      </PageShell>
    );
  }
  if (!result.ticket) notFound();
  const ticket = result.ticket;

  return (
    <PageShell width="reading">
      <Link href="/admin/tickets" className="text-sm text-wine/60">
        Volver al buzón
      </Link>
      <article className="mt-6 grid gap-5">
        <header className="grid gap-2">
          <p className="text-sm text-raspberry">{ticketStatusAdminLabel(ticket.status)} · {ticketCategoryLabel(ticket.category)}</p>
          <h1 className="font-serif text-4xl leading-tight">{ticket.subject?.trim() || "Sin asunto"}</h1>
          <p className="text-sm text-wine/70">
            {ticket.ownerName}
            {ticket.ownerEmail ? ` · ${ticket.ownerEmail}` : ""}
            {ticket.createdAt ? ` · ${formatDate(ticket.createdAt)}` : ""}
          </p>
        </header>
        <ul className="grid list-none gap-4 p-0">
          {ticket.messages.map((item) => {
            const fromAdmin = item.authorRole === "admin";
            return (
              <li key={item.id} className={`grid max-w-[85%] gap-1 ${fromAdmin ? "ml-auto" : "mr-auto"}`}>
                <div className={`overflow-hidden rounded-[1rem_1.15rem_0.95rem_1.2rem] border-2 ${fromAdmin ? "border-raspberry" : "border-wine/30"}`}>
                  <p className={`px-3 py-1.5 text-xs font-medium ${fromAdmin ? "bg-raspberry text-ivory" : "bg-white text-wine/70"}`}>
                    {fromAdmin ? "Respuesta" : `Mensaje de ${ticket.ownerName}`} · {formatDate(item.createdAt)}
                  </p>
                  <p className={`px-4 py-3 leading-7 whitespace-pre-wrap text-wine ${fromAdmin ? "bg-[#ffe4ec]" : "bg-white"}`}>
                    {item.content}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        <TicketReply ticketId={ticket.id} status={ticket.status} />
      </article>
    </PageShell>
  );
}
