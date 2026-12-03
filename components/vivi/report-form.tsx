"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createReport } from "@/lib/actions/messages";
import { Button } from "@/components/ui/button";
import { Field, controlClass } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";

export function ReportForm({ messageId }: { messageId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("Contenido inapropiado");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<"error" | "success">("success");

  if (!open) {
    return (
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        Reportar mensaje
      </Button>
    );
  }

  return (
    <form
      className="grid gap-4 rounded-2xl border border-wine/10 bg-white p-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const result = await createReport({ messageId, reason, description });
        setTone(result.ok ? "success" : "error");
        setMessage(result.message ?? null);
        if (result.ok) {
          setDescription("");
          router.refresh();
        }
      }}
    >
      {message ? <Notice tone={tone}>{message}</Notice> : null}
      <Field label="Motivo" htmlFor="reason">
        <input id="reason" className={controlClass} value={reason} onChange={(event) => setReason(event.target.value)} />
      </Field>
      <Field label="Detalle" htmlFor="description">
        <textarea id="description" className={`${controlClass} min-h-28 py-3`} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Enviar reporte</Button>
        <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
