import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MessageProse } from "@/components/messages/message-prose";
import { ReportForm } from "@/components/vivi/report-form";
import { PageShell } from "@/components/layout/page-shell";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { getMessageNeighbors, getReadableMessage, signAttachments } from "@/lib/data/messages";
import { formatDate } from "@/lib/format";
import { letterPaperSwatch } from "@/lib/paper";
import { PersonAvatar } from "@/components/profile/person-avatar";

export const metadata = { title: "Mensaje" };

export default function ViviMessagePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ViviMessageContent params={params} />
    </Suspense>
  );
}

async function ViviMessageContent({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole(["vivi"]);
  const { id } = await params;
  const result = await getReadableMessage(id);
  if (!result || result.message.status !== "published") notFound();

  const urls = await signAttachments(result.attachments, profile);
  const neighbors = result.message.published_at
    ? await getMessageNeighbors(result.message.published_at, result.message.id)
    : { previousId: null, nextId: null };

  return (
    <PageShell width="reading">
      <Link href="/vivi" className="text-sm text-wine/60">
        Volver a tus mensajes
      </Link>
      <article
        className="mt-6 grid gap-6 rounded-[1.6rem_2rem_1.5rem_1.8rem] border-2 border-wine px-6 py-8 shadow-[8px_10px_0_0_#f4c9d4] sm:px-10"
        style={{ backgroundColor: letterPaperSwatch(result.message.paper) }}
      >
        <header className="grid gap-3 border-b border-wine/10 pb-6">
          <p className="flex items-center gap-3 text-sm text-raspberry">
            <PersonAvatar name={result.authorName} image={result.authorImage} className="size-10 text-sm" />
            {result.authorName}
          </p>
          <h1 className="font-serif text-5xl leading-tight">{result.message.title || "Sin título"}</h1>
          <p className="text-sm text-wine/55">
            Publicado el {formatDate(result.message.published_at)}
            {result.message.updated_at !== result.message.created_at
              ? ` · Actualizado el ${formatDate(result.message.updated_at)}`
              : ""}
          </p>
        </header>
        <MessageProse content={result.message.content} />
        <div className="grid gap-4">
          {result.attachments.map((item) => {
            const url = urls.get(item.id);
            if (!url || item.processing_status !== "ready") return null;
            if (item.media_type === "image") {
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={item.id} src={url} alt={item.file_name} className="w-full rounded-2xl" loading="lazy" />
              );
            }
            return (
              <video key={item.id} className="w-full rounded-2xl" controls preload="none" playsInline>
                <source src={url} type={item.mime_type} />
              </video>
            );
          })}
        </div>
        <ReportForm messageId={result.message.id} />
      </article>
      <nav className="mt-10 flex items-center justify-between gap-3 text-sm" aria-label="Mensajes cercanos">
        {neighbors.previousId ? <Link href={`/vivi/mensajes/${neighbors.previousId}`}>Anterior</Link> : <span />}
        {neighbors.nextId ? <Link href={`/vivi/mensajes/${neighbors.nextId}`}>Siguiente</Link> : <span />}
      </nav>
    </PageShell>
  );
}
