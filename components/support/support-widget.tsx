"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  createSupportTicket,
  loadOwnSupport,
  loadOwnSupportThread,
  replyToSupportTicket,
} from "@/lib/actions/tickets";
import { sketchControl, sketchStamp } from "@/components/layout/sketch";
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
        className={`fixed right-4 bottom-4 z-40 grid size-16 -rotate-6 place-items-center hover:bg-burgundy ${sketchStamp}`}
        aria-label="Sugerencias y consultas"
        onClick={() => setOpen(true)}
      >
        <DrawnNoteIcon />
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed z-40 flex flex-col overflow-hidden rounded-[1.45rem_1.8rem_1.35rem_1.65rem] border-2 border-wine bg-[#fffdf8] shadow-[7px_8px_0_0_#f4c9d4] max-sm:inset-x-3 max-sm:top-20 max-sm:bottom-3 sm:right-5 sm:bottom-6 sm:h-[min(34rem,calc(100dvh-6rem))] sm:w-[22rem]"
    >
      <header className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="grid min-w-0 gap-2">
          <h2 id={titleId} className="font-serif text-xl leading-tight text-wine">
            {thread ? "Tu conversación" : "¿Tienes alguna sugerencia o algo que contarnos?"}
          </h2>
          <Squiggle />
          {thread ? (
            <p className="text-sm text-wine/70">{thread.subject?.trim() || "Sin asunto"}</p>
          ) : (
            <p className="text-sm leading-5 text-wine/65">Esto no se publica para Vivi. Llega solo a administración.</p>
          )}
        </div>
        <button
          type="button"
          className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-wine bg-white text-wine shadow-[2px_2px_0_0_#f4c9d4]"
          aria-label="Cerrar"
          onClick={() => setOpen(false)}
        >
          <DrawnCloseIcon />
        </button>
      </header>
      <div className="relative mt-3 grid min-h-0 flex-1 gap-4 overflow-y-auto px-4 py-4">
        <div className="pointer-events-none absolute top-1 bottom-3 left-4 w-px bg-raspberry/35" aria-hidden="true" />
        <div className="relative grid gap-4 pl-3">
        {thanks ? (
          <div className="grid justify-items-center gap-3 py-8 text-center">
            <CatSeal src="/gatos/gato-04.jpg" />
            <p className="font-serif text-2xl leading-snug text-wine">Muchas gracias por enviar el mensaje.</p>
          </div>
        ) : null}
        {!thanks && notice ? (
          <p className="rounded-[1rem_1.2rem_0.95rem_1.15rem] border-2 border-deep/50 bg-white px-3 py-2 text-sm leading-6 text-deep shadow-[2px_2px_0_0_#f4c9d4]">
            {notice}
          </p>
        ) : null}
        {!thanks && thread && threadId ? (
          <div className="grid gap-3">
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full border-2 border-wine bg-white text-wine shadow-[2px_2px_0_0_#f4c9d4]"
              aria-label="Volver al formulario"
              onClick={() => { setThread(null); setThreadId(null); }}
            >
              <DrawnBackIcon />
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
                <label className="grid gap-1 text-sm font-medium text-wine" htmlFor="support-follow-up">
                  Si quieres agregar algo más
                  <textarea id="support-follow-up" className={`${sketchControl} min-h-24 font-normal`} value={followUp} onChange={(event) => setFollowUp(event.target.value)} />
                </label>
                <button type="submit" className={`${sendButton} hover:bg-burgundy`} disabled={busy}>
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
              <label className="grid gap-1 text-sm font-medium text-wine" htmlFor="support-subject">
                Asunto
                <input id="support-subject" className={`${sketchControl} font-normal`} value={subject} maxLength={120} onChange={(event) => setSubject(event.target.value)} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-wine" htmlFor="support-category">
                Categoría
                <select id="support-category" className={`${sketchControl} font-normal`} value={category} onChange={(event) => setCategory(event.target.value as TicketCategory)}>
                  {ticketCategories.map((item) => (
                    <option key={item} value={item}>
                      {ticketCategoryLabel(item)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium text-wine" htmlFor="support-content">
                Mensaje
                <textarea id="support-content" className={`${sketchControl} min-h-28 font-normal`} required value={content} onChange={(event) => setContent(event.target.value)} />
              </label>
              <button type="submit" className={`${sendButton} hover:bg-burgundy`} disabled={busy}>
                Enviar mensaje
              </button>
            </form>
            {tickets.length > 0 ? (
              <div className="grid gap-3">
                <div className="grid w-fit gap-1">
                  <p className="font-serif text-xl leading-none text-wine">Tus mensajes</p>
                  <Squiggle />
                </div>
                <ul className="grid list-none gap-2 p-0">
                  {tickets.map((ticket) => (
                    <li key={ticket.id}>
                      <button
                        type="button"
                        className="w-full rounded-[1.05rem_1.3rem_1rem_1.2rem] border-2 border-wine px-3 py-2 text-left shadow-[3px_3px_0_0_#f4c9d4]"
                        style={{ backgroundColor: statusPaper(ticket.status) }}
                        onClick={() => void openThread(ticket.id)}
                      >
                        <span className="block text-xs tracking-[0.14em] text-raspberry uppercase">{ticketCategoryLabel(ticket.category)}</span>
                        <span className="block font-serif text-lg leading-tight text-wine">{ticket.subject?.trim() || ticketCategoryLabel(ticket.category)}</span>
                        <span className="text-sm text-wine/70">{ticketStatusLabel(ticket.status)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : null}
        </div>
      </div>
    </section>
  );
}

const sendButton = `${sketchStamp} inline-flex min-h-11 w-full items-center justify-center px-4 text-sm disabled:opacity-60`;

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
    <div className={`rounded-[1rem_1.2rem_0.95rem_1.15rem] border-2 px-3 py-3 shadow-[3px_3px_0_0_#f4c9d4] ${look}`}>
      <p className="font-serif text-lg leading-none text-wine">{ticketStatusLabel(status)}</p>
      <Squiggle />
      <p className="mt-2 text-sm leading-5 text-wine/70">{ticketStatusNote(status)}</p>
    </div>
  );
}

function statusPaper(status: TicketStatus) {
  if (status === "in_progress") return "#ffe4ec";
  if (status === "resolved") return "#e5f6e8";
  if (status === "closed") return "#fff3ea";
  return "#fffdf8";
}

function Squiggle() {
  return (
    <svg className="h-2 w-24 text-raspberry" viewBox="0 0 120 10" fill="none" aria-hidden="true">
      <path
        d="M2 6c12-4 18 4 30 1s16-6 28-2 18 5 30 0 16-4 26-1"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CatSeal({ src }: { src: string }) {
  return (
    <span className="grid size-16 -rotate-6 place-items-center rounded-full border-2 border-dashed border-wine/45 bg-white p-1 shadow-[2px_3px_0_0_#f4c9d4]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="size-full rounded-full object-cover" />
    </span>
  );
}

function DrawnNoteIcon() {
  return (
    <svg className="size-8" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M9 16.5c.3-6 5.2-10 15-10 11 0 16.5 5 16.5 13.2 0 8.4-5.6 14.3-15.2 15.2L14 42l.6-7.4C10.2 32.2 8.5 26.4 9 20.2c.1-1.3.1-2.5 0-3.7Z"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M17 19h14M17 25h8" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
    </svg>
  );
}

function DrawnBackIcon() {
  return (
    <svg className="size-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13 8.2H4.2M7.4 4.2 3.4 8.2l4 4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DrawnCloseIcon() {
  return (
    <svg className="size-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 3.5c3 2.6 6.2 6.4 10 9.2M13 3.4C9.6 6.4 6.2 9.6 3.2 13" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}
