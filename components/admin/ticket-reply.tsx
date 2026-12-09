"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { replyToSupportTicket, setSupportTicketStatus } from "@/lib/actions/tickets";
import { sketchControl } from "@/components/layout/sketch";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { ticketAcceptsReply, ticketStatuses, ticketStatusAdminLabel, type TicketStatus } from "@/lib/support";

export function TicketReply({ ticketId, status }: { ticketId: string; status: TicketStatus }) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [tone, setTone] = useState<"error" | "success">("success");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setBusy(true);
    const result = await action();
    setBusy(false);
    setTone(result.ok ? "success" : "error");
    setNotice(result.message ?? null);
    if (result.ok) {
      setContent("");
      router.refresh();
    }
  }

  return (
    <div className="grid gap-4">
      {notice ? <Notice tone={tone}>{notice}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        {ticketStatuses.map((item) => (
          <Button
            key={item}
            type="button"
            variant={item === status ? "primary" : "secondary"}
            disabled={busy || item === status}
            onClick={() => run(() => setSupportTicketStatus({ ticketId, status: item }))}
          >
            {ticketStatusAdminLabel(item)}
          </Button>
        ))}
      </div>
      {ticketAcceptsReply(status, true) ? (
        <form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => replyToSupportTicket({ ticketId, content }));
          }}
        >
          <label className="grid gap-1 text-sm text-wine" htmlFor="admin-ticket-reply">
            Responder
            <textarea id="admin-ticket-reply" className={`${sketchControl} min-h-28`} value={content} onChange={(event) => setContent(event.target.value)} />
          </label>
          <Button type="submit" disabled={busy}>
            Enviar respuesta
          </Button>
        </form>
      ) : (
        <p className="text-sm text-wine/60">Este mensaje está cerrado.</p>
      )}
    </div>
  );
}
