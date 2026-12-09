import Link from "next/link";
import { SquarePen } from "lucide-react";
import { Suspense } from "react";
import { DrawnHeading, SketchPage, sketchCard, sketchStamp } from "@/components/layout/sketch";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";
import { listOwnMessages, pageSize, parsePage } from "@/lib/data/messages";
import { formatDay, messageStatusLabel, previewText } from "@/lib/format";

export const metadata = { title: "Mis mensajes" };

export default function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MessagesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function MessagesContent({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const profile = await requireUser();
  const page = parsePage((await searchParams).page);
  const { messages, count } = await listOwnMessages(profile.id, page);

  return (
    <SketchPage>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="grid gap-2">
          <DrawnHeading>Mis mensajes</DrawnHeading>
          <p className="text-wine/70">Solo tú puedes ver y cambiar lo que escribes.</p>
        </div>
        <Link href="/mis-mensajes/nuevo" className={`inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-medium ${sketchStamp}`}>
          <SquarePen className="size-5 shrink-0" aria-hidden="true" />
          Nuevo mensaje
        </Link>
      </div>
      {messages.length === 0 ? (
        <div className={`${sketchCard} px-6 py-12`}>
          <p className="font-serif text-2xl">Todavía no has escrito ningún mensaje.</p>
          <p className="mt-2 text-wine/70">Cuando quieras, puedes empezar una carta para Vivi.</p>
        </div>
      ) : (
        <ul className="grid gap-4">
          {messages.map((message) => (
            <li key={message.id}>
              <Link href={`/mis-mensajes/${message.id}`} className={`grid gap-2 px-5 py-4 ${sketchCard}`}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-raspberry">{messageStatusLabel(message.status)}</span>
                  <span className="text-wine/50">{formatDay(message.updated_at)}</span>
                </div>
                <h2 className="font-serif text-2xl">{message.title || "Sin título"}</h2>
                <p className="text-wine/70">{previewText(message.content) || "Mensaje con archivos."}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} count={count} pageSize={pageSize} hrefFor={(next) => `/mis-mensajes?page=${next}`} drawn />
    </SketchPage>
  );
}
