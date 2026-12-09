import Link from "next/link";
import { Suspense } from "react";
import { ModerationControls } from "@/components/admin/controls";
import { PageShell } from "@/components/layout/page-shell";
import { PersonAvatar } from "@/components/profile/person-avatar";
import { MessageProse } from "@/components/messages/message-prose";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { listAdminMessages, pageSize, parsePage } from "@/lib/data/messages";
import { formatDay, messageStatusLabel } from "@/lib/format";
import { letterPaperSwatch } from "@/lib/paper";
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
  const profile = await requireRole(["admin"]);
  const params = await searchParams;
  const page = parsePage(params.page);
  const estado = filters.some(([value]) => value === params.estado) ? (params.estado ?? "") : "";
  const status = (estado || "") as "" | MessageStatus;
  const { messages, count } = await listAdminMessages(page, status, profile);

  return (
    <PageShell width="reading">
      <div className="mb-6 grid gap-2">
        <h1 className="font-serif text-4xl">Mensajes</h1>
        <p className="text-wine/70">Aquí se lee cada carta publicada, con su texto y sus archivos. Ocultar la retira del espacio de Vivi.</p>
      </div>
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        {filters.map(([value, label]) => (
          <Link
            key={label}
            href={value ? `/admin/mensajes?estado=${value}` : "/admin/mensajes"}
            className={`min-h-11 rounded-xl border px-3 py-2 ${value === estado ? "border-wine bg-white text-wine" : "border-wine/10 text-wine/70"}`}
          >
            {label}
          </Link>
        ))}
      </div>
      <ul className="grid gap-8">
        {messages.map((message) => (
          <li
            key={message.id}
            className="grid gap-5 rounded-[1.4rem_1.7rem_1.3rem_1.6rem] border-2 border-wine px-5 py-6 shadow-[6px_7px_0_0_#f4c9d4] sm:px-8"
            style={{ backgroundColor: letterPaperSwatch(message.paper) }}
          >
            <div className="flex items-center justify-between gap-3 text-sm text-wine/60">
              <p className="flex min-w-0 items-center gap-2">
                <PersonAvatar name={message.authorName} image={message.authorImage} className="size-8 text-xs" />
                <span className="truncate">{message.authorName}</span>
              </p>
              <p className="shrink-0 text-right">
                {messageStatusLabel(message.status as MessageStatus)}
                <span className="block">{formatDay(message.published_at ?? message.updated_at)}</span>
              </p>
            </div>
            <h2 className="font-serif text-3xl leading-tight text-wine">{message.title?.trim() || "Sin título"}</h2>
            <MessageProse content={message.content} />
            {message.media.length > 0 ? (
              <div className="grid gap-3">
                {message.media.map((file) => {
                  if (file.processingStatus !== "ready" || !file.url) {
                    return (
                      <p key={file.id} className="text-sm text-wine/60">
                        {file.fileName}: {file.processingStatus === "failed" ? "no se pudo preparar" : "en preparación"}
                      </p>
                    );
                  }
                  if (file.mediaType === "image") {
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={file.id} src={file.url} alt={file.fileName} className="w-full rounded-2xl" loading="lazy" />
                    );
                  }
                  return (
                    <video key={file.id} className="w-full rounded-2xl" controls preload="none" playsInline>
                      <source src={file.url} type={file.mimeType} />
                    </video>
                  );
                })}
              </div>
            ) : null}
            <ModerationControls messageId={message.id} status={message.status} />
          </li>
        ))}
      </ul>
      {messages.length === 0 ? <p className="text-wine/60">No hay mensajes en esta vista.</p> : null}
      <Pagination
        page={page}
        count={count}
        pageSize={pageSize}
        hrefFor={(next) => `/admin/mensajes?page=${next}${estado ? `&estado=${estado}` : ""}`}
      />
    </PageShell>
  );
}
