import { Suspense } from "react";
import { DrawnHeading, SketchPage } from "@/components/layout/sketch";
import { EnvelopePile, OpenArrival, type DeskLetter } from "@/components/vivi/message-desk";
import { Pagination } from "@/components/ui/pagination";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/lib/auth/session";
import { getPublishedPreview, listPublishedMessages, pageSize, parsePage } from "@/lib/data/messages";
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
  const profile = await requireRole(["vivi"]);
  const page = parsePage((await searchParams).page);
  const { messages, count, authors } = await listPublishedMessages(page);
  const letters = messages.map((message) => toLetter(message, authors));
  const featured = page === 1 ? letters[0] : undefined;
  const pile = featured ? letters.slice(1) : letters;
  const preview = featured ? await getPublishedPreview(featured.id, profile) : { images: [], hasVideo: false };

  return (
    <SketchPage width="wide">
      <div className="mx-auto grid max-w-3xl gap-10">
        <div className="grid gap-3">
          <p className="text-sm tracking-[0.16em] text-raspberry uppercase">Para ti</p>
          <DrawnHeading>Querida Vivi</DrawnHeading>
          <p className="max-w-xl text-lg leading-8 text-wine/70">Aquí están las cartas y los recuerdos que te han dejado.</p>
        </div>
        {letters.length === 0 ? (
          <EmptyDesk />
        ) : (
          <div>
            {featured ? <OpenArrival letter={featured} preview={preview} /> : null}
            {pile.length > 0 ? <EnvelopePile letters={pile} showRule={Boolean(featured)} /> : null}
          </div>
        )}
        <Pagination page={page} count={count} pageSize={pageSize} hrefFor={(next) => `/vivi?page=${next}`} drawn />
      </div>
    </SketchPage>
  );
}

function toLetter(
  message: {
    id: string;
    author_id: string | null;
    title: string | null;
    content: string;
    paper?: string | null;
    published_at: string | null;
  },
  authors: Map<string, { name: string; image: string | null }>,
): DeskLetter {
  const author = message.author_id ? authors.get(message.author_id) : undefined;
  return {
    id: message.id,
    title: message.title?.trim() || null,
    preview: previewText(message.content, 180),
    paper: message.paper ?? "ivory",
    day: formatDay(message.published_at),
    authorName: author?.name ?? "Alguien cercano",
    authorImage: author?.image ?? null,
  };
}

function EmptyDesk() {
  return (
    <div className="grid justify-items-center gap-4 rounded-[1.5rem_1.9rem_1.45rem_1.7rem] border-2 border-dashed border-wine bg-[#fffdf8] px-8 py-14 text-center shadow-[7px_8px_0_0_#f4c9d4]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/gatos/gato-03.jpg" alt="" className="size-24 rounded-full border-2 border-wine object-cover" />
      <p className="max-w-sm font-serif text-2xl leading-snug text-wine">Todavía no hay cartas. Cuando alguien te escriba, la primera aparecerá aquí.</p>
    </div>
  );
}
