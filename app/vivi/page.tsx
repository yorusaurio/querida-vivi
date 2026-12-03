import Link from "next/link";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { listPublishedMessages, pageSize, parsePage } from "@/lib/data/messages";
import { formatDay, previewText } from "@/lib/format";

export const metadata = { title: "Para Vivi" };

export default function ViviPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ViviContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ViviContent({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireRole(["vivi"]);
  const page = parsePage((await searchParams).page);
  const { messages, count, authors } = await listPublishedMessages(page);

  return (
    <PageShell width="reading">
      <div className="mb-10 grid gap-3">
        <p className="text-sm tracking-[0.16em] text-raspberry uppercase">Para ti</p>
        <h1 className="font-serif text-5xl">Querida Vivi</h1>
        <p className="text-lg leading-8 text-wine/70">
          Aquí están las cartas y los recuerdos que te han dejado. Nadie tiene que aprobarlos antes.
        </p>
      </div>
      {messages.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-wine/20 px-6 py-12 text-wine/70">
          Todavía no hay mensajes publicados. Cuando alguien comparta algo contigo, aparecerá aquí.
        </p>
      ) : (
        <ol className="grid gap-6">
          {messages.map((message) => (
            <li key={message.id} className="border-t border-wine/10 pt-5">
              <Link href={`/vivi/mensajes/${message.id}`} className="grid gap-2">
                <p className="text-sm text-wine/55">
                  {authors.get(message.author_id) ?? "Alguien cercano"} · {formatDay(message.published_at)}
                </p>
                <h2 className="font-serif text-3xl">{message.title || "Sin título"}</h2>
                <p className="leading-7 text-wine/75">{previewText(message.content, 220) || "Un mensaje con fotografías o video."}</p>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <Pagination page={page} count={count} pageSize={pageSize} hrefFor={(next) => `/vivi?page=${next}`} />
    </PageShell>
  );
}
