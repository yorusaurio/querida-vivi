"use client";

import { useState } from "react";
import Link from "next/link";
import { Mails, Pencil } from "lucide-react";
import { MediaCollage, type CollageItem } from "@/components/messages/media-collage";
import { MessageEditor, type ComposerAttachment } from "@/components/messages/message-editor";
import { formatDate } from "@/lib/format";
import { letterPaperSwatch } from "@/lib/paper";

export function SentLetter({
  userId,
  message,
  attachments,
}: {
  userId: string;
  message: {
    id: string;
    title: string | null;
    content: string;
    status: "published";
    publishedAt: string | null;
    paper?: string | null;
  };
  attachments: ComposerAttachment[];
}) {
  const [editing, setEditing] = useState(false);
  const photos: CollageItem[] = attachments
    .filter((item) => item.mediaType === "image" || item.mediaType === "video")
    .map((item) => ({
      key: item.id,
      name: item.fileName,
      kind: item.mediaType,
      src: item.url,
      note: item.processingStatus === "ready" ? null : item.processingStatus === "failed" ? "No se pudo preparar" : "En preparación",
    }));

  if (editing) {
    return (
      <div className="grid gap-4">
        <button type="button" className="w-fit text-sm text-wine/70" onClick={() => setEditing(false)}>
          Ver la carta
        </button>
        <MessageEditor userId={userId} message={message} attachments={attachments} />
      </div>
    );
  }

  return (
    <article
      className="relative rounded-[1.6rem_2rem_1.5rem_1.8rem] border-2 border-wine px-6 py-8 shadow-[8px_10px_0_0_#f4c9d4] sm:px-12 sm:py-10"
      style={{ backgroundColor: letterPaperSwatch(message.paper) }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="grid gap-2">
          <p className="text-sm tracking-[0.18em] text-raspberry uppercase">Para Vivi</p>
          {message.publishedAt ? <p className="text-sm text-wine/55">{formatDate(message.publishedAt)}</p> : null}
        </div>
        <div className="grid size-[4.5rem] shrink-0 -rotate-6 place-items-center overflow-hidden rounded-lg border-2 border-dashed border-wine/40 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gatos/gato-03.jpg" alt="" className="size-full object-cover" />
        </div>
      </div>
      <h1 className="mt-8 font-serif text-4xl leading-tight text-wine">{message.title?.trim() || "Sin título"}</h1>
      <svg className="mt-3 h-2 w-32 text-raspberry" viewBox="0 0 120 10" fill="none" aria-hidden="true">
        <path d="M2 6c12-4 18 4 30 1s16-6 28-2 18 5 30 0 16-4 26-1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      {message.content.trim() ? (
        <p className="mt-8 font-serif text-xl leading-9 whitespace-pre-wrap text-wine">{message.content}</p>
      ) : null}
      {photos.length > 0 ? (
        <div className="mt-8">
          <MediaCollage items={photos} />
        </div>
      ) : null}
      <p className="mt-8 text-xs leading-5 text-wine/50">Te avisaremos cuando Vivi lo haya revisado.</p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/mis-mensajes"
          aria-label="Mis mensajes"
          className="grid size-11 place-items-center rounded-full border-2 border-wine bg-white text-wine shadow-[2px_3px_0_0_#f4c9d4]"
        >
          <Mails className="size-5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          aria-label="Editar"
          className="grid size-11 place-items-center rounded-full border-2 border-wine bg-white text-wine shadow-[2px_3px_0_0_#f4c9d4]"
          onClick={() => setEditing(true)}
        >
          <Pencil className="size-5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
