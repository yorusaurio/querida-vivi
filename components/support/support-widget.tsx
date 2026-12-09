"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import {
  createSupportTicket,
  loadOwnSupport,
  loadOwnSupportThread,
  replyToSupportTicket,
} from "@/lib/actions/tickets";
import { sketchControl, sketchInk, sketchStamp } from "@/components/layout/sketch";
import { ticketAcceptsReply, ticketCategories, ticketCategoryLabel, ticketStatusLabel, ticketStatusNote, type TicketCategory, type TicketStatus } from "@/lib/support";

type TicketSummary = {
  id: string;
  subject: string | null;
  category: TicketCategory;
  status: TicketStatus;
  updatedAt: string;
};

type ThreadMessage = {
  id: string;
  authorRole: "participant" | "admin";
  content: string;
  createdAt: string;
};

export function SupportWidget() {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [thread, setThread] = useState<{ subject: string | null; status: TicketStatus; messages: ThreadMessage[] } | null>(null);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<TicketCategory>("suggestion");
  const [content, setContent] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [thanks, setThanks] = useState(false);
  const [busy, setBusy] = useState(false);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void loadOwnSupport().then((result) => {
      if (!active) return;
      setTickets(result.tickets);
      if (!result.ok && result.message) setNotice(result.message);
    });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);

  async function openThread(ticketId: string) {
    setThreadId(ticketId);
    setNotice(null);
    const result = await loadOwnSupportThread(ticketId);
    if (!result.ok || !result.ticket) {
      setNotice(result.message ?? "No encontramos ese mensaje.");
      return;
    }
    setThread({
      subject: result.ticket.subject,
      status: result.ticket.status,
      messages: result.ticket.messages,
    });
  }

  async function sendTicket() {
    setBusy(true);
    setNotice(null);
    const result = await createSupportTicket({ subject, category, content });
    setBusy(false);
    if (!result.ok) {
      setNotice(result.message ?? "No pudimos enviar el mensaje.");
      return;
    }
    setSubject("");
    setContent("");
    setThanks(true);
    setNotice("Muchas gracias por enviar el mensaje.");
    closeTimer.current = window.setTimeout(() => {
      setOpen(false);
      setThanks(false);
      setNotice(null);
      setThread(null);
      setThreadId(null);
    }, 1400);
  }

  async function sendFollowUp() {
    if (!threadId) return;
    setBusy(true);
    setNotice(null);
    const result = await replyToSupportTicket({ ticketId: threadId, content: followUp });
    setBusy(false);
    if (!result.ok) {
      setNotice(result.message ?? "No pudimos enviar el mensaje.");
      return;
    }
    setFollowUp("");
    await openThread(threadId);
  }

  if (!open) {
    return (
      <button
        type="button"
        className={`fixed right-4 bottom-4 z-40 grid size-14 place-items-center ${sketchStamp}`}
        aria-label="Sugerencias y consultas"
        onClick={() => setOpen(true)}
      >
        <MessageCircle className="size-6" aria-hidden="true" />
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed z-40 flex flex-col overflow-hidden border-2 border-wine bg-[#fffdf8] shadow-[6px_7px_0_0_#f4c9d4] max-sm:inset-x-3 max-sm:top-20 max-sm:bottom-3 sm:right-5 sm:bottom-6 sm:h-[min(34rem,calc(100dvh-6rem))] sm:w-[22rem] rounded-[1.2rem_1.5rem_1.15rem_1.4rem]"
    >
      <header className="flex items-start justify-between gap-3 border-b border-wine/10 px-4 py-3">
        <div>
          <h2 id={titleId} className="font-serif text-xl leading-tight text-wine">
            {thread ? "Tu conversación" : "¿Tienes alguna sugerencia o algo que contarnos?"}
          </h2>
          {thread ? (
            <p className="mt-1 text-sm text-wine/70">{thread.subject?.trim() || "Sin asunto"}</p>
          ) : (
            <p className="mt-1 text-xs leading-5 text-wine/55">Esto no se publica para Vivi. Llega solo a administración.</p>
          )}
        </div>
        <button type="button" className="grid size-10 shrink-0 place-items-center text-wine" aria-label="Cerrar" onClick={() => setOpen(false)}>
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>
      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto px-4 py-4">
        {thanks ? (
          <p className="font-serif text-2xl leading-snug text-wine">Muchas gracias por enviar el mensaje.</p>
        ) : null}
        {!thanks && notice ? <p className="text-sm leading-6 text-wine">{notice}</p> : null}
        {!thanks && thread && threadId ? (
          <div className="grid gap-3">
            <button type="button" className="w-fit text-sm text-raspberry" onClick={() => { setThread(null); setThreadId(null); }}>
              Volver al formulario
            </button>
            <StatusCard status={thread.status} />
            <div className="grid gap-3">
              {thread.messages.map((item) => {
                const mine = item.authorRole !== "admin";
                return (
                  <article
                    key={item.id}
                    className={`overflow-hidden rounded-[1.05rem_1.25rem_1rem_1.15rem] border-2 shadow-[3px_3px_0_0_#f4c9d4] ${mine ? "border-wine/35 bg-white" : "border-wine bg-[#fff3ea]"}`}
                  >
                    <p className={`px-3 py-1.5 font-serif text-sm ${mine ? "text-wine/60" : "bg-wine text-ivory"}`}>
                      {mine ? "Tu mensaje" : "Respuesta"}
                    </p>
                    <p className="px-3 py-3 text-sm leading-6 whitespace-pre-wrap text-wine">{item.content}</p>
                  </article>
                );
              })}
            </div>
            {ticketAcceptsReply(thread.status, false) ? (
              <form
                className="grid gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendFollowUp();
                }}
              >
                <label className="grid gap-1 text-sm text-wine" htmlFor="support-follow-up">
                  Si quieres agregar algo más
                  <textarea id="support-follow-up" className={`${sketchControl} min-h-24`} value={followUp} onChange={(event) => setFollowUp(event.target.value)} />
                </label>
                <button type="submit" className={`${sketchStamp} min-h-11 px-4 text-sm`} disabled={busy}>
                  Enviar mensaje
                </button>
              </form>
            ) : null}
          </div>
        ) : !thanks ? (
          <>
            <form
              className="grid gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void sendTicket();
              }}
            >
              <label className="grid gap-1 text-sm text-wine" htmlFor="support-subject">
                Asunto
                <input id="support-subject" className={sketchControl} value={subject} maxLength={120} onChange={(event) => setSubject(event.target.value)} />
              </label>
              <label className="grid gap-1 text-sm text-wine" htmlFor="support-category">
                Categoría
                <select id="support-category" className={sketchControl} value={category} onChange={(event) => setCategory(event.target.value as TicketCategory)}>
                  {ticketCategories.map((item) => (
                    <option key={item} value={item}>
                      {ticketCategoryLabel(item)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm text-wine" htmlFor="support-content">
                Mensaje
                <textarea id="support-content" className={`${sketchControl} min-h-28`} required value={content} onChange={(event) => setContent(event.target.value)} />
              </label>
              <button type="submit" className={`${sketchStamp} min-h-11 px-4 text-sm`} disabled={busy}>
                Enviar mensaje
              </button>
            </form>
            {tickets.length > 0 ? (
              <div className="grid gap-2">
                <p className="text-sm text-wine/70">Tus mensajes</p>
                <ul className="grid list-none gap-2 p-0">
                  {tickets.map((ticket) => (
                    <li key={ticket.id}>
                      <button type="button" className={`${sketchInk} w-full px-3 py-2 text-left text-sm`} onClick={() => void openThread(ticket.id)}>
                        <span className="block font-medium">{ticket.subject?.trim() || ticketCategoryLabel(ticket.category)}</span>
                        <span className="text-wine/60">{ticketStatusLabel(ticket.status)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}

function StatusCard({ status }: { status: TicketStatus }) {
  const look =
    status === "in_progress"
      ? "border-raspberry bg-[#ffe4ec]"
      : status === "resolved"
        ? "border-wine bg-[#e5f6e8]"
        : status === "closed"
          ? "border-wine/40 bg-[#fff3ea]"
          : "border-wine/35 bg-white";
  return (
    <div className={`rounded-[1rem_1.2rem_0.95rem_1.15rem] border-2 px-3 py-2 shadow-[3px_3px_0_0_#f4c9d4] ${look}`}>
      <p className="font-serif text-lg leading-none text-wine">{ticketStatusLabel(status)}</p>
      <p className="mt-1 text-sm leading-5 text-wine/70">{ticketStatusNote(status)}</p>
    </div>
  );
}
